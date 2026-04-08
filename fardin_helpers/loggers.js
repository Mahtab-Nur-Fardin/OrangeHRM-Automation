import fs from 'fs-extra';
import path from 'path';

/**
 * Enhanced Logger Utility for Test Automation Framework
 * Features:
 * - Multiple log levels (DEBUG, STEP, PASS, FAIL, INFO, WARN, ERROR)
 * - Console + File logging with colors
 * - Test boundary markers (start/end)
 * - Performance timing
 * - Stack trace capture for errors
 * - Configurable verbosity
 */
class Logger {
    constructor() {
        this.logDir = 'fardin_logs';
        this.logFile = null;
        this.currentTestName = null;
        this.testStartTime = null;
        this.debugMode = process.env.DEBUG === 'true' || false;
        this.ensureLogDirectory();
        this.initializeSessionLog();
    }

    /**
     * Ensure logs directory exists
     */
    ensureLogDirectory() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }

    /**
     * Initialize session-level log file
     */
    initializeSessionLog() {
        const date = new Date();
        const dateStr = date.toISOString().split('T')[0]; // YYYY-MM-DD
        const timeStr = date.toTimeString().split(' ')[0].replace(/:/g, '-'); // HH-MM-SS
        this.logFile = path.join(this.logDir, `test-session-${dateStr}-${timeStr}.log`);
        
        this.writeToFile('='.repeat(80));
        this.writeToFile(`TEST SESSION STARTED: ${date.toISOString()}`);
        this.writeToFile('='.repeat(80));
    }

    /**
     * Get current timestamp in readable format
     * @returns {string} Formatted timestamp
     */
    getTimestamp() {
        const now = new Date();
        return now.toISOString().replace('T', ' ').substring(0, 19);
    }

    /**
     * Write directly to log file (no console)
     * @param {string} message - Message to write
     */
    writeToFile(message) {
        try {
            fs.appendFileSync(this.logFile, message + '\n');
        } catch (error) {
            console.error('Failed to write to log file:', error.message);
        }
    }

    /**
     * Core logging method - writes to console and file
     * @param {string} level - Log level
     * @param {string} message - Log message
     * @param {string} color - ANSI color code for console
     * @param {boolean} forceLog - Force logging even if debug mode is off
     */
    writeLog(level, message, color = '\x1b[0m', forceLog = true) {
        // Skip debug logs if debug mode is off
        if (level === 'DEBUG' && !this.debugMode && !forceLog) {
            return;
        }

        const timestamp = this.getTimestamp();
        const logMessage = `[${timestamp}] [${level}] ${message}`;

        // Console output with color
        console.log(`${color}${logMessage}\x1b[0m`);

        // File output
        this.writeToFile(logMessage);
    }

    /**
     * Mark the start of a test case
     * @param {string} testName - Name of the test
     */
    testStart(testName) {
        this.currentTestName = testName;
        this.testStartTime = Date.now();
        
        const separator = '─'.repeat(80);
        this.writeToFile('');
        this.writeToFile(separator);
        this.writeLog('TEST START', `${testName}`, '\x1b[95m'); // Magenta
        this.writeToFile(separator);
    }

    /**
     * Mark the end of a test case with duration
     * @param {string} status - Test status (PASSED/FAILED)
     */
    testEnd(status = 'COMPLETED') {
        const duration = this.testStartTime 
            ? ((Date.now() - this.testStartTime) / 1000).toFixed(2) 
            : 'N/A';
        
        const separator = '─'.repeat(80);
        const color = status === 'PASSED' ? '\x1b[92m' : '\x1b[91m'; // Bright green/red
        
        this.writeLog('TEST END', `${status} Duration: ${duration}s`, color);
        this.writeToFile(separator);
        this.writeToFile('');
        
        this.currentTestName = null;
        this.testStartTime = null;
    }

    /**
     * Log a test step/action
     * @param {string} message - Step description
     */
    step(message) {
        this.writeLog('STEP', `${message}`, '\x1b[36m'); // Cyan
    }

    /**
     * Log a successful action/assertion
     * @param {string} message - Success message
     */
    pass(message) {
        this.writeLog('PASS', `${message}`, '\x1b[32m'); // Green
    }

    /**
     * Log a failure with optional error details
     * @param {string} message - Failure message
     * @param {Error} [error] - Optional error object for stack trace
     */
    fail(message, error = null) {
        this.writeLog('FAIL', `${message}`, '\x1b[31m'); // Red
        
        if (error && error.stack) {
            this.writeToFile('Stack Trace:');
            this.writeToFile(error.stack);
        }
    }

    /**
     * Log general information
     * @param {string} message - Info message
     */
    info(message) {
        this.writeLog('INFO', `${message}`, '\x1b[37m'); // White
    }

    /**
     * Log a warning
     * @param {string} message - Warning message
     */
    warn(message) {
        this.writeLog('WARN', `${message}`, '\x1b[33m'); // Yellow
    }

    /**
     * Log an error with stack trace
     * @param {string} message - Error message
     * @param {Error} [error] - Optional error object
     */
    error(message, error = null) {
        this.writeLog('ERROR', `${message}`, '\x1b[31m'); // Red
        
        if (error && error.stack) {
            this.writeToFile('Error Stack:');
            this.writeToFile(error.stack);
        }
    }

    /**
     * Log debug information (only shown if DEBUG=true)
     * @param {string} message - Debug message
     */
    debug(message) {
        this.writeLog('DEBUG', `${message}`, '\x1b[90m', false); // Gray
    }

    /**
     * Log data in JSON format for debugging
     * @param {string} label - Data label
     * @param {*} data - Data to log
     */
    data(label, data) {
        if (this.debugMode) {
            this.writeLog('DATA', `${label}:`, '\x1b[90m', true);
            const formatted = JSON.stringify(data, null, 2);
            formatted.split('\n').forEach(line => {
                this.writeToFile(`       ${line}`);
            });
        }
    }

    /**
     * Start a performance timer
     * @param {string} label - Timer label
     */
    startTimer(label) {
        this[`timer_${label}`] = Date.now();
        this.debug(`Timer started: ${label}`);
    }

    /**
     * End a performance timer and log duration
     * @param {string} label - Timer label
     */
    endTimer(label) {
        const startTime = this[`timer_${label}`];
        if (startTime) {
            const duration = ((Date.now() - startTime) / 1000).toFixed(2);
            this.info(`${label}: ${duration}s`);
            delete this[`timer_${label}`];
        } else {
            this.warn(`Timer '${label}' was not started`);
        }
    }

    /**
     * Enable debug mode programmatically
     */
    enableDebug() {
        this.debugMode = true;
        this.info('Debug mode enabled');
    }

    /**
     * Disable debug mode programmatically
     */
    disableDebug() {
        this.debugMode = false;
        this.info('Debug mode disabled');
    }

    /**
     * Get the current log file path
     * @returns {string} Log file path
     */
    getLogFilePath() {
        return this.logFile;
    }
}

// Export singleton instance
const logger = new Logger();
export default logger;