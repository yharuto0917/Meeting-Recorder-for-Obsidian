/**
 * RPCClient
 * Handles JSON-RPC communication with Python backend
 */

import { Writable, Readable } from 'stream';
import {
	RPCRequest,
	RPCResponse,
	RPCError,
	RPCErrorCode,
	ProgressParams
} from '../types';
import { logger } from '../utils/logger';

interface PendingRequest {
	resolve: (result: any) => void;
	reject: (error: Error) => void;
	timeout: NodeJS.Timeout;
}

export class RPCClient {
	private requestId = 0;
	private pendingRequests = new Map<number, PendingRequest>();
	private onProgressCallback?: (params: ProgressParams) => void;
	private buffer = '';

	constructor(
		private stdin: Writable,
		private stdout: Readable
	) {
		this.setupStreamHandlers();
	}

	/**
	 * Setup stdout stream handlers
	 */
	private setupStreamHandlers(): void {
		this.stdout.on('data', (data: Buffer) => {
			this.buffer += data.toString();
			this.processBuffer();
		});

		this.stdout.on('error', (error: Error) => {
			logger.error('RPC stdout error:', error);
			this.rejectAllPending(error);
		});

		this.stdout.on('end', () => {
			logger.info('RPC stdout ended');
			this.rejectAllPending(new Error('Python process ended'));
		});
	}

	/**
	 * Process buffered data line by line
	 */
	private processBuffer(): void {
		const lines = this.buffer.split('\n');
		this.buffer = lines.pop() || ''; // Keep incomplete line in buffer

		for (const line of lines) {
			if (line.trim()) {
				try {
					const data = JSON.parse(line);
					this.handleMessage(data);
				} catch (error) {
					logger.error('Failed to parse RPC message:', error as Error, line);
				}
			}
		}
	}

	/**
	 * Handle incoming JSON-RPC message
	 */
	private handleMessage(data: any): void {
		if ('id' in data) {
			// Response
			this.handleResponse(data as RPCResponse);
		} else if ('method' in data) {
			// Notification
			this.handleNotification(data);
		}
	}

	/**
	 * Handle RPC response
	 */
	private handleResponse(response: RPCResponse): void {
		const pending = this.pendingRequests.get(response.id);

		if (!pending) {
			logger.warn('Received response for unknown request:', response.id);
			return;
		}

		clearTimeout(pending.timeout);
		this.pendingRequests.delete(response.id);

		if (response.error) {
			const error = this.createErrorFromRPCError(response.error);
			pending.reject(error);
		} else {
			pending.resolve(response.result);
		}
	}

	/**
	 * Handle RPC notification
	 */
	private handleNotification(notification: any): void {
		if (notification.method === 'progress') {
			const params = notification.params as ProgressParams;
			if (this.onProgressCallback) {
				this.onProgressCallback(params);
			}
		} else {
			logger.debug('Received notification:', notification);
		}
	}

	/**
	 * Call RPC method
	 */
	async call<T = any>(
		method: string,
		params: any,
		timeout: number = 300000 // 5 minutes default
	): Promise<T> {
		const id = ++this.requestId;

		const request: RPCRequest = {
			jsonrpc: '2.0',
			id,
			method,
			params
		};

		return new Promise<T>((resolve, reject) => {
			// Setup timeout
			const timeoutHandle = setTimeout(() => {
				this.pendingRequests.delete(id);
				reject(new Error(`RPC call timeout: ${method}`));
			}, timeout);

			// Store pending request
			this.pendingRequests.set(id, {
				resolve,
				reject,
				timeout: timeoutHandle
			});

			// Send request
			try {
				const message = JSON.stringify(request) + '\n';
				this.stdin.write(message);
				logger.debug(`RPC call: ${method}`, params);
			} catch (error) {
				clearTimeout(timeoutHandle);
				this.pendingRequests.delete(id);
				reject(error);
			}
		});
	}

	/**
	 * Send notification (no response expected)
	 */
	async notify(method: string, params: any): Promise<void> {
		const notification = {
			jsonrpc: '2.0',
			method,
			params
		};

		const message = JSON.stringify(notification) + '\n';
		this.stdin.write(message);
		logger.debug(`RPC notify: ${method}`, params);
	}

	/**
	 * Set progress callback
	 */
	onProgress(callback: (params: ProgressParams) => void): void {
		this.onProgressCallback = callback;
	}

	/**
	 * Clean up
	 */
	dispose(): void {
		this.rejectAllPending(new Error('RPC client disposed'));
		this.pendingRequests.clear();
		this.onProgressCallback = undefined;
	}

	/**
	 * Reject all pending requests
	 */
	private rejectAllPending(error: Error): void {
		for (const [id, pending] of this.pendingRequests) {
			clearTimeout(pending.timeout);
			pending.reject(error);
		}
		this.pendingRequests.clear();
	}

	/**
	 * Create Error from RPC error
	 */
	private createErrorFromRPCError(rpcError: RPCError): Error {
		const error = new Error(rpcError.message);
		(error as any).code = rpcError.code;
		(error as any).data = rpcError.data;
		return error;
	}

	/**
	 * Get error code name
	 */
	static getErrorCodeName(code: number): string {
		for (const [name, value] of Object.entries(RPCErrorCode)) {
			if (value === code) {
				return name;
			}
		}
		return `UNKNOWN_ERROR_${code}`;
	}
}
