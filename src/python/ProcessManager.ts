/**
 * ProcessManager
 * Manages Python child processes
 */

import { spawn, ChildProcess } from 'child_process';
import { join } from 'path';
import { RPCClient } from './RPCClient';
import { ProgressParams } from '../types';
import { logger } from '../utils/logger';

export interface PythonConfig {
	pythonPath: string;
	scriptPath: string;
	timeout: number;
}

export class PythonProcess {
	constructor(
		private process: ChildProcess,
		public rpcClient: RPCClient,
		public id: string
	) {}

	/**
	 * Call RPC method
	 */
	async call<T = any>(method: string, params: any, timeout?: number): Promise<T> {
		return await this.rpcClient.call<T>(method, params, timeout);
	}

	/**
	 * Set progress callback
	 */
	onProgress(callback: (params: ProgressParams) => void): void {
		this.rpcClient.onProgress(callback);
	}

	/**
	 * Check if process is running
	 */
	isRunning(): boolean {
		return this.process.exitCode === null && !this.process.killed;
	}

	/**
	 * Kill process
	 */
	async kill(): Promise<void> {
		if (!this.isRunning()) {
			return;
		}

		return new Promise<void>((resolve) => {
			this.process.once('exit', () => {
				this.rpcClient.dispose();
				resolve();
			});

			this.process.kill('SIGTERM');

			// Force kill after 5 seconds
			setTimeout(() => {
				if (this.isRunning()) {
					this.process.kill('SIGKILL');
				}
			}, 5000);
		});
	}
}

export class ProcessManager {
	private activeProcesses = new Map<string, PythonProcess>();
	private processIdCounter = 0;
	private pythonPath: string;
	private scriptBasePath: string;

	constructor(
		pluginDir: string,
		pythonPath: string = 'python3'
	) {
		this.pythonPath = pythonPath;
		this.scriptBasePath = join(pluginDir, 'python');
		logger.info('ProcessManager initialized', { pluginDir, pythonPath });
	}

	/**
	 * Initialize Python environment
	 */
	async initialize(): Promise<void> {
		// Check if Python is available
		try {
			await this.checkPythonAvailability();
			logger.info('Python environment is available');
		} catch (error) {
			logger.error('Python environment check failed:', error as Error);
			throw new Error(
				'Python is not available. Please install Python 3.9 or later.'
			);
		}
	}

	/**
	 * Spawn new Python process
	 */
	async spawn(scriptName: string = 'main.py'): Promise<PythonProcess> {
		const processId = `python-${++this.processIdCounter}`;
		const scriptPath = join(this.scriptBasePath, scriptName);

		logger.info('Spawning Python process:', { processId, scriptPath });

		const childProcess = spawn(this.pythonPath, ['-u', scriptPath], {
			stdio: ['pipe', 'pipe', 'pipe'],
			env: {
				...process.env,
				PYTHONUNBUFFERED: '1'
			}
		});

		// Setup stderr handler
		childProcess.stderr?.on('data', (data: Buffer) => {
			const message = data.toString().trim();
			if (message) {
				logger.warn(`Python stderr [${processId}]:`, message);
			}
		});

		// Setup exit handler
		childProcess.on('exit', (code, signal) => {
			logger.info(`Python process exited [${processId}]:`, { code, signal });
			this.activeProcesses.delete(processId);
		});

		// Setup error handler
		childProcess.on('error', (error: Error) => {
			logger.error(`Python process error [${processId}]:`, error);
			this.activeProcesses.delete(processId);
		});

		// Create RPC client
		const rpcClient = new RPCClient(
			childProcess.stdin!,
			childProcess.stdout!
		);

		// Create PythonProcess wrapper
		const pythonProcess = new PythonProcess(childProcess, rpcClient, processId);

		// Store active process
		this.activeProcesses.set(processId, pythonProcess);

		// Wait a bit to ensure process is ready
		await new Promise(resolve => setTimeout(resolve, 500));

		// Verify process is still running
		if (!pythonProcess.isRunning()) {
			this.activeProcesses.delete(processId);
			throw new Error('Python process failed to start');
		}

		logger.info('Python process spawned successfully:', processId);
		return pythonProcess;
	}

	/**
	 * Kill specific process
	 */
	async kill(processId: string): Promise<void> {
		const pythonProcess = this.activeProcesses.get(processId);
		if (pythonProcess) {
			await pythonProcess.kill();
			this.activeProcesses.delete(processId);
		}
	}

	/**
	 * Kill all processes
	 */
	async killAll(): Promise<void> {
		const killPromises: Promise<void>[] = [];

		for (const [id, pythonProcess] of this.activeProcesses) {
			killPromises.push(pythonProcess.kill());
		}

		await Promise.all(killPromises);
		this.activeProcesses.clear();

		logger.info('All Python processes killed');
	}

	/**
	 * Get active process count
	 */
	getActiveProcessCount(): number {
		return this.activeProcesses.size;
	}

	/**
	 * Check if Python is available
	 */
	private async checkPythonAvailability(): Promise<void> {
		return new Promise<void>((resolve, reject) => {
			const checkProcess = spawn(this.pythonPath, ['--version']);

			checkProcess.on('close', (code) => {
				if (code === 0) {
					resolve();
				} else {
					reject(new Error(`Python check failed with code ${code}`));
				}
			});

			checkProcess.on('error', (error) => {
				reject(error);
			});

			// Timeout after 5 seconds
			setTimeout(() => {
				checkProcess.kill();
				reject(new Error('Python check timeout'));
			}, 5000);
		});
	}

	/**
	 * Find Python executable
	 */
	static async findPython(): Promise<string> {
		const candidates = ['python3', 'python', 'py'];

		for (const candidate of candidates) {
			try {
				await new Promise<void>((resolve, reject) => {
					const checkProcess = spawn(candidate, ['--version']);
					checkProcess.on('close', (code) => {
						if (code === 0) resolve();
						else reject();
					});
					checkProcess.on('error', reject);
					setTimeout(() => {
						checkProcess.kill();
						reject();
					}, 3000);
				});

				return candidate;
			} catch {
				continue;
			}
		}

		throw new Error('Python executable not found');
	}

	/**
	 * Check health of all processes
	 */
	isHealthy(): boolean {
		for (const pythonProcess of this.activeProcesses.values()) {
			if (!pythonProcess.isRunning()) {
				return false;
			}
		}
		return true;
	}

	/**
	 * Clean up on plugin unload
	 */
	async dispose(): Promise<void> {
		await this.killAll();
		logger.info('ProcessManager disposed');
	}
}
