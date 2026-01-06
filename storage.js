// LocalStorage management for game state persistence

const STORAGE_KEY = 'checkersGameState';
const STATS_KEY = 'checkersGameStats';

/**
 * Save the current game state to localStorage
 * @param {Object} gameState - The game state object to save
 */
function saveGameState(gameState) {
    try {
        const serializedState = JSON.stringify(gameState);
        localStorage.setItem(STORAGE_KEY, serializedState);
        return true;
    } catch (error) {
        console.error('Error saving game state:', error);
        return false;
    }
}

/**
 * Load the game state from localStorage
 * @returns {Object|null} The saved game state or null if not found
 */
function loadGameState() {
    try {
        const serializedState = localStorage.getItem(STORAGE_KEY);
        if (serializedState === null) {
            return null;
        }
        return JSON.parse(serializedState);
    } catch (error) {
        console.error('Error loading game state:', error);
        return null;
    }
}

/**
 * Clear the saved game state from localStorage
 */
function clearGameState() {
    try {
        localStorage.removeItem(STORAGE_KEY);
        return true;
    } catch (error) {
        console.error('Error clearing game state:', error);
        return false;
    }
}

/**
 * Save game statistics (wins, losses, etc.)
 * @param {Object} stats - Statistics object
 */
function saveGameStats(stats) {
    try {
        const currentStats = loadGameStats() || {
            redWins: 0,
            blackWins: 0,
            totalGames: 0,
            averageGameLength: 0
        };

        const updatedStats = {
            ...currentStats,
            ...stats
        };

        localStorage.setItem(STATS_KEY, JSON.stringify(updatedStats));
        return true;
    } catch (error) {
        console.error('Error saving game stats:', error);
        return false;
    }
}

/**
 * Load game statistics from localStorage
 * @returns {Object|null} The saved statistics or null
 */
function loadGameStats() {
    try {
        const serializedStats = localStorage.getItem(STATS_KEY);
        if (serializedStats === null) {
            return null;
        }
        return JSON.parse(serializedStats);
    } catch (error) {
        console.error('Error loading game stats:', error);
        return null;
    }
}

/**
 * Check if a saved game exists
 * @returns {boolean} True if saved game exists
 */
function hasSavedGame() {
    return localStorage.getItem(STORAGE_KEY) !== null;
}

/**
 * Auto-save game state (can be called periodically)
 * @param {Object} gameState - The game state to auto-save
 */
function autoSaveGame(gameState) {
    return saveGameState(gameState);
}

/**
 * Get storage information
 * @returns {Object} Information about localStorage usage
 */
function getStorageInfo() {
    try {
        const hasSaved = hasSavedGame();
        const hasStats = localStorage.getItem(STATS_KEY) !== null;

        return {
            hasSavedGame: hasSaved,
            hasStats: hasStats,
            storageAvailable: isLocalStorageAvailable()
        };
    } catch (error) {
        console.error('Error getting storage info:', error);
        return {
            hasSavedGame: false,
            hasStats: false,
            storageAvailable: false
        };
    }
}

/**
 * Check if localStorage is available
 * @returns {boolean} True if localStorage is available
 */
function isLocalStorageAvailable() {
    try {
        const test = '__localStorage_test__';
        localStorage.setItem(test, test);
        localStorage.removeItem(test);
        return true;
    } catch (error) {
        return false;
    }
}

/**
 * Export game state as JSON file
 * @param {Object} gameState - The game state to export
 */
function exportGameState(gameState) {
    try {
        const dataStr = JSON.stringify(gameState, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        const url = URL.createObjectURL(dataBlob);

        const link = document.createElement('a');
        link.href = url;
        link.download = `checkers-game-${new Date().toISOString().slice(0, 10)}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);

        return true;
    } catch (error) {
        console.error('Error exporting game state:', error);
        return false;
    }
}

/**
 * Import game state from JSON file
 * @param {File} file - The file to import
 * @returns {Promise<Object>} Promise resolving to the game state
 */
function importGameState(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = (e) => {
            try {
                const gameState = JSON.parse(e.target.result);
                resolve(gameState);
            } catch (error) {
                reject(new Error('Invalid game state file'));
            }
        };

        reader.onerror = () => {
            reject(new Error('Error reading file'));
        };

        reader.readAsText(file);
    });
}

// Auto-save functionality
let autoSaveInterval = null;

/**
 * Enable auto-save with specified interval
 * @param {Function} getGameState - Function that returns current game state
 * @param {number} intervalMs - Auto-save interval in milliseconds (default: 30 seconds)
 */
function enableAutoSave(getGameState, intervalMs = 30000) {
    if (autoSaveInterval) {
        clearInterval(autoSaveInterval);
    }

    autoSaveInterval = setInterval(() => {
        const gameState = getGameState();
        if (gameState) {
            autoSaveGame(gameState);
        }
    }, intervalMs);
}

/**
 * Disable auto-save
 */
function disableAutoSave() {
    if (autoSaveInterval) {
        clearInterval(autoSaveInterval);
        autoSaveInterval = null;
    }
}
