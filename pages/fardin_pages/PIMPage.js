import BasePage from './BasePage.js';

/**
 * PIMPage - Page Object for OrangeHRM PIM Module (Employee List view)
 *
 */
export default class PIMPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);

        this.locators = {
            pimPageHeader: '.oxd-topbar-body',
            employeeListHeading: page.getByRole('heading', { name: 'Employee Information' }),
            addEmployeeTab: page.getByRole('link', { name: 'Add Employee' })
        };
    }

    /**
     * Verify PIM module is loaded
     * @returns {Promise<boolean>}
     */
    async isPIMLoaded() {
        return await this.isVisible(this.locators.employeeListHeading, 60000);
    }

    /**
     * Click Add Employee tab
     */
    async navigateToAddEmployee() {
        this.logger.step('Navigating to Add Employee tab');
        await this.click(this.locators.addEmployeeTab);
        await this.waitForURL('**/pim/addEmployee', { timeout: 20000 });
        this.logger.pass('Successfully navigated to Add Employee tab');
    }
}