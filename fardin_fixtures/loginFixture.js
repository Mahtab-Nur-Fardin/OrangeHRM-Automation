import { test as base } from '@playwright/test';
import LoginPage from '../pages/fardin_pages/LoginPage.js';
import DashboardPage from '../pages/fardin_pages/DashboardPage.js';
import ExcelHelper from '../fardin_helpers/ExcelHelper.js';
import logger from '../fardin_helpers/loggers.js';
import path from 'path';

/**
 * Login Fixture   
 */

export const test = base.extend({
    /**
     * Excel Helper Fixture
     * Provides Excel data management across all tests
     */
    excelHelper: async ({}, use) => {
        logger.info('Fixture: Initializing Excel Helper');
        
        try {
            const excelPath = path.resolve('fardin_test-data/TestData.xlsx');
            const excel = new ExcelHelper(excelPath);
            logger.pass('Excel Helper initialized');
            
            await use(excel);
            logger.debug('Fixture: Excel Helper cleanup completed');
            
        } catch (error) {
            logger.fail('Fixture: Failed to initialize Excel Helper', error);
            throw error;
        }
    },

    /**
     * Login Credentials Fixture
     * Reads admin credentials from Excel (LoginData sheet)
     */
    loginCredentials: async ({ excelHelper }, use) => {
        logger.info('Fixture: Loading login credentials from Excel');
        
        try {
            const credentials = excelHelper.readRow('LoginData', 1);
            logger.pass(`Credentials loaded: ${credentials.Username}`);
            
            await use(credentials);
            
        } catch (error) {
            logger.fail('Fixture: Failed to load credentials', error);
            throw error;
        }
    },

    /**
     * 
     * Authenticated Page Fixture
     * Provides a logged-in page instance ready for testing
     * 
     * @param {Page} page - Playwright page instance
     * @param {Object} loginCredentials - Credentials from Excel
     * @returns {Page} Authenticated page instance
     */
    authenticatedPage: async ({ page, loginCredentials }, use) => {
        logger.step('Fixture: Starting automatic login');
        
        const loginPage = new LoginPage(page);
        
        try {
            await loginPage.login(
                loginCredentials.Username, 
                loginCredentials.Password
            );
            
            // Verify login success
            const loginSuccess = await loginPage.isLoginSuccessful();
            
            if (!loginSuccess) {
                throw new Error(
                    'Fixture: Login verification failed - Dashboard not visible. ' +
                    'Check credentials or server status.'
                );
            }
            
            logger.pass('FIXTURE: AUTHENTICATED PAGE READY');
            
            // Provide authenticated page to test
            await use(page);
            
            logger.debug('Fixture: Authenticated page cleanup completed');
            
        } catch (error) {
            logger.fail('Fixture: Login failed', error);
            
            // Take screenshot for debugging
            await loginPage.takeScreenshot(`fixture-login-failure-${Date.now()}`)
            
            throw new Error(
                `Fixture: Login failed - Cannot proceed with test.\n` +
                `Error: ${error.message}\n` +
                `Check screenshot and logs for details.`
            );
        }
    },

    /**
     * Dashboard Page Fixture
     * Provides pre-initialized Dashboard page object
     */
    dashboardPage: async ({ authenticatedPage }, use) => {
        logger.info('Fixture: Initializing Dashboard page object');
        
        try {
            const dashboard = new DashboardPage(authenticatedPage);
            
            const isDashboard = await dashboard.isDashboardLoaded();
            if (!isDashboard) {
                logger.warn('Dashboard not fully loaded');
            } else {
                logger.pass('Dashboard page ready');
            }
            
            await use(dashboard);
            logger.debug('Fixture: Dashboard cleanup completed');
            
        } catch (error) {
            logger.fail('Fixture: Dashboard initialization failed', error);
            throw error;
        }
    },

    /**
     * Login Page Fixture
     * For tests that need to test login functionality itself
     * Does NOT perform automatic login
     */
    loginPage: async ({ page }, use) => {
        logger.info('Fixture: Initializing LoginPage for login tests');
        
        const login = new LoginPage(page);
        await use(login);
        
        logger.debug('Fixture: LoginPage cleanup completed');
    }
});

export { expect } from '@playwright/test';