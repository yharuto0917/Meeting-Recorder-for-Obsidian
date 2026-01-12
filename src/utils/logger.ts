/**
 * Logger
 * Logging utility for the plugin
 */

export enum LogLevel {
	DEBUG = 0,
	INFO = 1,
	WARN = 2,
	ERROR = 3
}

export class Logger {
	private static instance: Logger;
	private logLevel: LogLevel = LogLevel.INFO;
	private prefix = '[AI Meeting Recorder]';

	private constructor() {}

	static getInstance(): Logger {
		if (!Logger.instance) {
			Logger.instance = new Logger();
		}
		return Logger.instance;
	}

	setLogLevel(level: LogLevel): void {
		this.logLevel = level;
	}

	debug(message: string, ...args: any[]): void {
		if (this.logLevel <= LogLevel.DEBUG) {
			console.log(`${this.prefix} [DEBUG]`, message, ...args);
		}
	}

	info(message: string, ...args: any[]): void {
		if (this.logLevel <= LogLevel.INFO) {
			console.info(`${this.prefix} [INFO]`, message, ...args);
		}
	}

	warn(message: string, ...args: any[]): void {
		if (this.logLevel <= LogLevel.WARN) {
			console.warn(`${this.prefix} [WARN]`, message, ...args);
		}
	}

	error(message: string, error?: Error, ...args: any[]): void {
		if (this.logLevel <= LogLevel.ERROR) {
			console.error(`${this.prefix} [ERROR]`, message, error, ...args);
		}
	}

	group(label: string): void {
		if (this.logLevel <= LogLevel.DEBUG) {
			console.group(`${this.prefix} ${label}`);
		}
	}

	groupEnd(): void {
		if (this.logLevel <= LogLevel.DEBUG) {
			console.groupEnd();
		}
	}

	time(label: string): void {
		console.time(`${this.prefix} ${label}`);
	}

	timeEnd(label: string): void {
		console.timeEnd(`${this.prefix} ${label}`);
	}
}

// Export singleton instance
export const logger = Logger.getInstance();
