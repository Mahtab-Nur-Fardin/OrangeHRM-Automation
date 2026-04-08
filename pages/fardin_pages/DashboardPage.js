import BasePage from './BasePage.js';

/**
 * DashboardPage - Page Object for OrangeHRM Dashboard
 *
 */

export default class DashboardPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);

        this.locators = {
            dashboardHeading: page.getByRole('heading', { name: 'Dashboard' }),
            sidebarPIM: page.getByRole('link', { name: 'PIM' })
        };
    }

    /**
     * Verify dashboard page is fully loaded
     * @returns {Promise<boolean>}
     */
    async isDashboardLoaded() {
        return await this.isVisible(this.locators.dashboardHeading, 20000);
    }

    /**
     * Navigate to PIM module via sidebar
     */
    async navigateToPIM() {
        this.logger.step('Navigating to PIM module from sidebar');
        await this.click(this.locators.sidebarPIM);
        await this.waitForURL('**/pim/viewEmployeeList', { timeout: 20000 });
        this.logger.pass('Successfully navigated to PIM module');
    }
}