import BasePage from './BasePage.js';

/**
 * LoginPage - Page Object for OrangeHRM Login Page
 * Handles all interactions with login page
 */
export default class LoginPage extends BasePage {
    /**
     * Constructor
     * @param {import('@playwright/test').Page} page - Playwright page object
     */
    constructor(page) {
        super(page);

        // Define locators for login page elements
        this.locators = {
            usernameInput: page.getByRole('textbox', { name: 'Username' }),
            passwordInput: page.getByRole('textbox', { name: 'Password' }),
            loginButton: page.getByRole('button', { name: 'Login' }),
            dashboardHeading: page.getByRole('heading', { name: 'Dashboard' })
        };
    }

    /**
     * Navigate to the login page
     */
    async navigateToLoginPage() {
        await this.goto('/web/index.php/auth/login'); 
    }

    /**
    * Verify login page is fully loaded and ready for interaction
    * @returns {Promise<boolean>}
    */
    async isLoginPageReady() {
        this.logger.step('Verifying login page is ready');

        const timeout = 10000; 
        try {
            // Check all elements in parallel for speed
            const [usernameVisible, passwordVisible, buttonVisible] = await Promise.all([
                this.isVisible(this.locators.usernameInput, timeout),
                this.isVisible(this.locators.passwordInput, timeout),
                this.isVisible(this.locators.loginButton, timeout)
            ]);

            // Detailed failure logging with screenshots
            const failures = [];

            if (!usernameVisible) {
                failures.push('Username field');
                this.logger.warn('Username field not visible');
            }

            if (!passwordVisible) {
                failures.push('Password field');
                this.logger.warn('Password field not visible');
            }

            if (!buttonVisible) {
                failures.push('Login button');
                this.logger.warn('Login button not visible');
            }

            // If any failures, take screenshot and return false
            if (failures.length > 0) {
                this.logger.fail(`Login page missing elements: ${failures.join(', ')}`);
                await this.takeScreenshot(`login-page-missing-${Date.now()}`);
                return false;
            }

            this.logger.pass('Login page fully loaded and ready');
            return true;

        } catch (error) {
            this.logger.fail('Login page readiness check failed', error);
            await this.takeScreenshot(`login-page-error-${Date.now()}`);
            return false;
        }
    }

    async fillUsername(username) {
        await this.fill(this.locators.usernameInput, username);
    }

    async fillPassword(password) {
        await this.fill(this.locators.passwordInput, password);
    }

    async clickLoginButton() {
        await this.click(this.locators.loginButton);
    }

    async waitForDashboard() {
        this.logger.step('Waiting for dashboard to load');
        await this.waitForURL('**/dashboard/index', {
            timeout: 15000
        });
        await this.waitForElement(this.locators.dashboardHeading, 10000);
        this.logger.pass('Dashboard loaded successfully');
    }

    /**
     * Complete login flow with page readiness validation
     * @param {string} username
     * @param {string} password
     */
    async login(username, password) {
        this.logger.startTimer('Login Flow');

        await this.navigateToLoginPage();

        // VALIDATE page is ready before interacting
        const pageReady = await this.isLoginPageReady();
        if (!pageReady) {
            throw new Error('Login page failed to load - cannot proceed with login');
        }

        // Fill credentials and submit
        await this.fillUsername(username);
        await this.fillPassword(password);
        await this.clickLoginButton();
        await this.waitForDashboard();

        this.logger.endTimer('Login Flow');
        this.logger.pass('Login completed successfully');
    }

    async isLoginSuccessful() {
        const dashboardVisible = await this.isVisible(this.locators.dashboardHeading, 20000);

        if (dashboardVisible) {
            this.logger.pass('Login verification: SUCCESSFUL');
        } else {
            this.logger.fail('Login verification: FAILED - Dashboard not visible');
        }

        return dashboardVisible;
    }
}