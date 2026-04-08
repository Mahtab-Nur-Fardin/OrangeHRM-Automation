import logger from '../../fardin_helpers/loggers.js';

/**
 * BasePage - Base Class for All Page Objects
 * Contains common methods and utilities used across all pages
 * Implements safe interaction methods with built in waits and error handling
 */
export default class BasePage {
    /**
     * Constructor
     * @param {import('@playwright/test').Page} page - Playwright page object
     */
    constructor(page) {
        this.page = page;
        this.logger = logger;
        this.defaultTimeout = 30000;
    }

    /**
     * Convert string selector or Locator to Locator object
     * @param {string|Locator} locator - String selector or Locator object
     * @returns {Locator} Playwright Locator object
     * @private
     */
    _getLocator(locator) {
        if (typeof locator === 'string') {
            return this.page.locator(locator);
        }
        return locator;
    }

    /**
     * Get readable locator description for logging
     * @param {string|Locator} locator - String selector or Locator object
     * @returns {string} Human-readable locator description
     * @private
     */
    _getLocatorDescription(locator) {
        if (typeof locator === 'string') {
            return locator;
        }
        // For Locator objects, return a generic description
        return '[Playwright Locator]';
    }

    /**
     * Navigate to a URL with performance tracking
     * @param {string} url - URL to navigate to (can be relative or absolute)
     * @param {Object} options - Navigation options (waitUntil, timeout)
     */
    async goto(url, options = {}) {
        const defaultOptions = {
            waitUntil: 'domcontentloaded',
            timeout: 30000
        };

        try {
            logger.step(`Navigating to: ${url}`);
            logger.startTimer('Navigation');

            await this.page.goto(url, { ...defaultOptions, ...options });

            logger.endTimer('Navigation');
            logger.pass(`Successfully navigated to: ${url}`);
        } catch (error) {
            logger.fail(`Failed to navigate to ${url}`, error);
            await this.takeScreenshot(`navigation-error-${Date.now()}`);
            throw error;
        }
    }

    /**
     * Wait for URL to match pattern
     * @param {string|RegExp} urlPattern - URL pattern to wait for
     * @param {Object} options - Wait options
     */
    async waitForURL(urlPattern, options = {}) {
        try {
            logger.step(`Waiting for URL to match: ${urlPattern}`);
            await this.page.waitForURL(urlPattern, {
                timeout: this.defaultTimeout,
                ...options
            });
            logger.pass(`URL matched pattern: ${urlPattern}`);
        } catch (error) {
            logger.fail(`URL wait timeout for pattern: ${urlPattern}`, error);
            logger.info(`Current URL: ${this.getCurrentURL()}`);
            await this.takeScreenshot(`url-wait-error-${Date.now()}`);
            throw error;
        }
    }

    /**
     * Wait for page load state
     * @param {string} state - Load state ('load', 'domcontentloaded', 'networkidle')
     * @param {number} timeout - Timeout in milliseconds
     */
    async waitForLoadState(state = 'load', timeout = 30000) {
        try {
            logger.debug(`Waiting for page load state: ${state}`);
            await this.page.waitForLoadState(state, { timeout });
            logger.debug(`Page load state reached: ${state}`);
        } catch (error) {
            logger.warn(`Failed to reach load state '${state}' within timeout`);
            throw error;
        }
    }

    /**
     * Safe click with wait and error handling
     * @param {string|Locator} locator - Element locator (string or Locator object)
     * @param {Object} options - Click options (timeout, force, delay, etc.)
     */
    async click(locator, options = {}) {
        const loc = this._getLocator(locator);
        const locDesc = this._getLocatorDescription(locator);

        try {
            logger.step(`Clicking element: ${locDesc}`);

            // Wait for element to be visible and enabled
            await loc.waitFor({ state: 'visible', timeout: this.defaultTimeout });

            await loc.click({
                timeout: this.defaultTimeout,
                ...options
            });

            logger.pass(`Successfully clicked: ${locDesc}`);
        } catch (error) {
            logger.fail(`Failed to click element: ${locDesc}`, error);
            await this.takeScreenshot(`click-error-${Date.now()}`);
            throw error;
        }
    }

    /**
     * Safe fill/type with wait, type safety, and enterprise logging
     * @param {string|Locator} locator - Element locator
     * @param {string|number|null|undefined} text - Value to fill
     * @param {Object} options - Fill options (timeout, force, noWaitAfter)
     */
    async fill(locator, text, options = {}) {
        const loc = this._getLocator(locator);
        const locDesc = this._getLocatorDescription(locator);

        try {
            // Convert everything safely to string
            const value =
                text !== undefined && text !== null
                    ? String(text).trim()
                    : '';

            // Mask sensitive fields (basic enterprise protection)
            const isSensitive =
                locDesc.toLowerCase().includes('password');

            const logValue = isSensitive ? '********' : value;

            this.logger.step(`Filling '${locDesc}' with: "${logValue}"`);

            // Wait for element to be visible & editable
            await loc.waitFor({
                state: 'visible',
                timeout: this.defaultTimeout
            });

            await loc.waitFor({
                state: 'attached',
                timeout: this.defaultTimeout
            });

            // Clear safely
            await loc.fill('', { timeout: this.defaultTimeout });

            // Fill value
            await loc.fill(value, {
                timeout: this.defaultTimeout,
                ...options
            });

            this.logger.pass(`Successfully filled '${locDesc}'`);
        } catch (error) {
            this.logger.fail(`Failed to fill '${locDesc}'`, error);
            await this.takeScreenshot(`fill-error-${Date.now()}`);
            throw error;
        }
    }

    /**
     * Wait for element to be visible
     * @param {string|Locator} locator - Element locator
     * @param {number} timeout - Timeout in milliseconds
     */
    async waitForElement(locator, timeout = this.defaultTimeout) {
        const loc = this._getLocator(locator);
        const locDesc = this._getLocatorDescription(locator);

        try {
            logger.debug(`Waiting for element to be visible: ${locDesc}`);
            await loc.waitFor({ state: 'visible', timeout });
            logger.debug(`Element is visible: ${locDesc}`);
        } catch (error) {
            logger.fail(`Element not visible within ${timeout}ms: ${locDesc}`, error);
            await this.takeScreenshot(`element-wait-error-${Date.now()}`);
            throw error;
        }
    }

    /**
     * Get element text content
     * @param {string|Locator} locator - Element locator
     * @returns {Promise<string>} Element text
     */
    async getTextContent(locator) {
        const loc = this._getLocator(locator);
        const locDesc = this._getLocatorDescription(locator);

        try {
            logger.debug(`Getting text from: ${locDesc}`);
            await loc.waitFor({ state: 'visible', timeout: this.defaultTimeout });
            const text = await loc.textContent();
            logger.debug(`Text retrieved from '${locDesc}': "${text}"`);
            return text?.trim() || '';
        } catch (error) {
            logger.fail(`Failed to get text from '${locDesc}'`, error);
            throw error;
        }
    }

    /**
     * Get input value
     * @param {string|Locator} locator - Input element locator
     * @returns {Promise<string>} Input value
     */
    async getInputValue(locator) {
        const loc = this._getLocator(locator);
        const locDesc = this._getLocatorDescription(locator);

        try {
            logger.debug(`Getting input value from: ${locDesc}`);
            await loc.waitFor({ state: 'visible', timeout: this.defaultTimeout });
            const value = await loc.inputValue();
            logger.debug(`Input value from '${locDesc}': "${value}"`);
            return value;
        } catch (error) {
            logger.fail(`Failed to get input value from '${locDesc}'`, error);
            throw error;
        }
    }
    
    /**
     * Check if element is visible
     * @param {string|Locator} locator - Element locator
     * @param {number} timeout - Timeout in milliseconds
     * @returns {Promise<boolean>} True if visible
     */
    async isVisible(locator, timeout = 5000) {
        const loc = this._getLocator(locator);
        const locDesc = this._getLocatorDescription(locator);

        try {
            await loc.waitFor({ state: 'visible', timeout });
            logger.debug(`Element '${locDesc}' is visible`);
            return true;
        } catch (error) {
            logger.debug(`Element '${locDesc}' is not visible`);
            return false;
        }
    }

    /**
     * Check if checkbox/radio is checked
     * @param {string|Locator} locator - Element locator
     * @returns {Promise<boolean>} True if checked
     */
    async isChecked(locator) {
        const loc = this._getLocator(locator);
        const locDesc = this._getLocatorDescription(locator);

        try {
            await loc.waitFor({ state: 'visible', timeout: this.defaultTimeout });
            const checked = await loc.isChecked();
            logger.debug(`Element '${locDesc}' checked: ${checked}`);
            return checked;
        } catch (error) {
            logger.debug(`Failed to check if '${locDesc}' is checked`);
            return false;
        }
    }

    /**
     * Get current page title
     * @returns {Promise<string>} Page title
     */
    async getTitle() {
        try {
            const title = await this.page.title();
            logger.debug(`Page title: ${title}`);
            return title;
        } catch (error) {
            logger.fail('Failed to get page title', error);
            throw error;
        }
    }

    /**
     * Get current URL
     * @returns {string} Current URL
     */
    getCurrentURL() {
        const url = this.page.url();
        logger.debug(`Current URL: ${url}`);
        return url;
    }

    /**
     * Take screenshot on demand with automatic naming
     * @param {string} name - Screenshot name (without extension)
     * @returns {Promise<string>} Screenshot file path
     */
    async takeScreenshot(name) {
        try {
            const screenshotPath = `test-results/screenshots/${name}.png`;
            await this.page.screenshot({
                path: screenshotPath,
                fullPage: true
            });
            logger.info(`Screenshot saved: ${screenshotPath}`);
            return screenshotPath;
        } catch (error) {
            logger.warn(`Failed to take screenshot '${name}': ${error.message}`);
            return null;
        }
    }

    /**
     * Reload current page
     */
    async reload() {
        try {
            logger.step('Reloading page');
            await this.page.reload({ waitUntil: 'domcontentloaded' });
            logger.pass('Page reloaded successfully');
        } catch (error) {
            logger.fail('Failed to reload page', error);
            throw error;
        }
    }
}