/**
 * StateManager
 * Manages application state with pub-sub pattern
 */

import { AppState, StateListener, Unsubscribe } from '../types';

export class StateManager {
	private state: AppState;
	private listeners: Map<keyof AppState, Set<StateListener>> = new Map();

	constructor(initialState?: Partial<AppState>) {
		this.state = {
			isRecording: false,
			isPaused: false,
			isProcessing: false,
			currentRecording: null,
			processingQueue: [],
			recentRecordings: [],
			...initialState
		};
	}

	/**
	 * Get current state (read-only)
	 */
	getState(): Readonly<AppState> {
		return { ...this.state };
	}

	/**
	 * Get specific state value
	 */
	get<K extends keyof AppState>(key: K): AppState[K] {
		return this.state[key];
	}

	/**
	 * Set state updates
	 */
	setState(updates: Partial<AppState>): void {
		const changedKeys: (keyof AppState)[] = [];

		for (const key in updates) {
			if (Object.prototype.hasOwnProperty.call(updates, key)) {
				const typedKey = key as keyof AppState;
				const oldValue = this.state[typedKey];
				const newValue = updates[typedKey];

				if (oldValue !== newValue) {
					(this.state as any)[typedKey] = newValue;
					changedKeys.push(typedKey);
				}
			}
		}

		// Notify listeners
		changedKeys.forEach(key => {
			this.notifyListeners(key, this.state[key]);
		});
	}

	/**
	 * Subscribe to state changes
	 */
	subscribe<K extends keyof AppState>(
		key: K,
		listener: StateListener<AppState[K]>
	): Unsubscribe {
		if (!this.listeners.has(key)) {
			this.listeners.set(key, new Set());
		}

		const listeners = this.listeners.get(key)!;
		listeners.add(listener as StateListener);

		// Return unsubscribe function
		return () => {
			listeners.delete(listener as StateListener);
			if (listeners.size === 0) {
				this.listeners.delete(key);
			}
		};
	}

	/**
	 * Subscribe to all state changes
	 */
	subscribeAll(listener: StateListener<AppState>): Unsubscribe {
		const unsubscribes: Unsubscribe[] = [];

		const keys: (keyof AppState)[] = [
			'isRecording',
			'isPaused',
			'isProcessing',
			'currentRecording',
			'processingQueue',
			'recentRecordings'
		];

		keys.forEach(key => {
			unsubscribes.push(
				this.subscribe(key, () => listener(this.getState()))
			);
		});

		return () => {
			unsubscribes.forEach(unsub => unsub());
		};
	}

	/**
	 * Reset to initial state
	 */
	reset(): void {
		this.state = {
			isRecording: false,
			isPaused: false,
			isProcessing: false,
			currentRecording: null,
			processingQueue: [],
			recentRecordings: []
		};

		// Notify all listeners
		this.listeners.forEach((listeners, key) => {
			this.notifyListeners(key, this.state[key]);
		});
	}

	/**
	 * Clear all listeners
	 */
	clearListeners(): void {
		this.listeners.clear();
	}

	/**
	 * Notify listeners of state change
	 */
	private notifyListeners<K extends keyof AppState>(key: K, value: AppState[K]): void {
		const listeners = this.listeners.get(key);
		if (listeners) {
			listeners.forEach(listener => {
				try {
					listener(value);
				} catch (error) {
					console.error(`Error in state listener for ${String(key)}:`, error);
				}
			});
		}
	}

	/**
	 * Debug: Log current state
	 */
	debugState(): void {
		console.log('Current State:', this.state);
		console.log('Active Listeners:', Array.from(this.listeners.keys()));
	}
}
