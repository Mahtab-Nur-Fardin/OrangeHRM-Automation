import BasePage from './BasePage.js';

/**
 * AddEmployeePage - Page Object for OrangeHRM Add Employee
 * 
 * Handles employee creation with login credentials
 * Supports photo upload and unique ID generation
 * 
 * @extends BasePage
 */
export default class AddEmployeePage extends BasePage {
    /**
     * Constructor - Initialize all locators
     * @param {import('@playwright/test').Page} page - Playwright page object
     */
    constructor(page) {
        super(page);

        this.locators = {
            addEmployeeHeading: page.getByRole('heading', { name: 'Add Employee' }),
            firstNameInput: page.getByPlaceholder('First Name'),
            middleNameInput: page.getByPlaceholder('Middle Name'),
            lastNameInput: page.getByPlaceholder('Last Name'),
            employeeIdInput: page
                .locator('.oxd-input-group')
                .filter({ has: page.locator('label', { hasText: 'Employee Id' }) })
                .locator('input.oxd-input'),
            photoUploadInput: 'input[type="file"]',
            createLoginToggle: page.locator('.oxd-switch-wrapper'),
            usernameInput: page
                .locator('.oxd-input-group')
                .filter({ has: page.locator('label', { hasText: 'Username' }) })
                .locator('input.oxd-input'),
            passwordInput: page.locator('input[type="password"]').nth(0),
            confirmPasswordInput: page.locator('input[type="password"]').nth(1),
            statusGroupField: page.locator('.--status-grouped-field'),
            saveButton: page.getByRole('button', { name: 'Save' }),
            successToast: page.locator('.oxd-toast--success'),
            errorToast: page.locator('.oxd-toast--error')
        };
    }

    /**
     * Check if Add Employee page is loaded
     * @returns {Promise<boolean>} True if page is loaded
     */
    async isAddEmployeePageLoaded() {
        return await this.isVisible(this.locators.addEmployeeHeading, 20000);
    }

    /**
     * Fill employee first name
     * @param {string} firstName - Employee's first name
     */
    async fillFirstName(firstName) {
        this.logger.step('Filling Employee First Name');
        await this.fill(this.locators.firstNameInput, firstName);
        this.logger.pass('Successfully filled Employee First Name');

    }

    /**
     * Fill employee middle name
     * @param {string} middleName - Employee's middle name
     */
    async fillMiddleName(middleName) {
        this.logger.step('Filling Employee Middle Name');
        await this.fill(this.locators.middleNameInput, middleName);
        this.logger.pass('Successfully filled Employee Middle Name');
    }

    /**
     * Fill employee last name
     * @param {string} lastName - Employee's last name
     */
    async fillLastName(lastName) {
        this.logger.step('Filling Employee Last Name');
        await this.fill(this.locators.lastNameInput, lastName);
        this.logger.pass('Successfully filled Employee Last Name');
    }

    /**
     * Get the auto-generated or manually set Employee ID
     * @returns {Promise<string>} Current Employee ID value
     */
    async getEmployeeId() {
        const employeeId = await this.getInputValue(this.locators.employeeIdInput);
        this.logger.info(`Captured Employee ID: ${employeeId}`);
        return employeeId;
    }

    /**
     * Set a specific Employee ID (overrides auto-generated)
     * @param {string} employeeId - Employee ID to set
     */
    async setEmployeeId(employeeId) {
        this.logger.step(`Setting Employee ID: ${employeeId}`);
        await this.fill(this.locators.employeeIdInput, employeeId);
        this.logger.pass('Employee ID setting successful');

    }

    /**
     * Generate a unique Employee ID to avoid conflicts
     * Format: EMP + last 4 digits of timestamp + 3-digit random
     * Example: EMP6293781
     * 
     * @returns {string} Unique employee ID (10 characters max)
     */
    generateUniqueEmployeeId() {
        const timestamp = Date.now().toString().slice(-4); // Last 4 digits
        const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0'); // 3 digits
        const uniqueId = `EMP${timestamp}${random}`; // Total: 10 chars
        
        this.logger.info(`Generated unique Employee ID: ${uniqueId}`);
        return uniqueId;
    }

    /**
     * Upload employee photograph
     * @param {string} imagePath - Path to image file (relative or absolute)
     */
    async uploadPhoto(imagePath) {
        this.logger.step(`Uploading employee photo: ${imagePath}`);
        await this.page.locator(this.locators.photoUploadInput).setInputFiles(imagePath);
        this.logger.pass('Employee photo uploaded successfully');
    }

    /**
     * Enable "Create Login Details" section
     * Toggles switch and waits for login fields to appear
     */
    async enableCreateLoginDetails() {
        this.logger.step('Toggling ON: Create Login Details');
        await this.click(this.locators.createLoginToggle);
        
        // Wait for password field to confirm section is visible
        await this.waitForElement(this.locators.passwordInput, 10000);
        
        this.logger.pass('Create Login Details section is now visible');
    }

    /**
     * Fill login username for employee
     * @param {string} username - Username for employee login
     */
    async fillLoginUsername(username) {
        this.logger.step('Filling login username');
        await this.fill(this.locators.usernameInput, username);
        this.logger.pass('Successfully filled login username');

    }

    /**
     * Fill password for employee login
     * @param {string} password - Password (must meet complexity requirements)
     */
    async fillPassword(password) {
        this.logger.step('Filling Password for Employee Login');
        await this.fill(this.locators.passwordInput, password);
        this.logger.pass('Successfully filled employee password');

    }

    /**
     * Fill confirm password field
     * @param {string} password - Password confirmation (must match password)
     */
    async fillConfirmPassword(password) {
        this.logger.step('Filling Confirmed Password field for Employee login');
        await this.fill(this.locators.confirmPasswordInput, password);
        this.logger.pass('Successfully filled employee cofirmed password');

    }

    /**
     * Select employee status (Enabled/Disabled)
     * Uses radio button selection with dynamic label text
     * 
     * @param {string} status - Status to select (e.g., "Enabled", "Disabled")
     */
    async selectStatus(status) {
        this.logger.step(`Selecting status: "${status}"`);
        
        const radioLabel = this.locators.statusGroupField.locator(
            '.oxd-radio-wrapper label', 
            { hasText: status }
        );
        
        await this.click(radioLabel);
        this.logger.pass(`Status set to: "${status}"`);
    }

    /**
     * Click Save button to submit employee form
     */
    async clickSave() {
        this.logger.step('Clicking save button to submit employee form');
        await this.click(this.locators.saveButton);
        this.logger.pass('Saved button clicked successfully');

        
        
    }

    /**
     * Wait for success toast message after save
     * Includes fallback to check for redirect if toast doesn't appear
     * 
     * @returns {Promise<string>} Success message text
     * @throws {Error} If save fails or error toast appears
     */
    async waitForSuccessToast() {
        this.logger.step('Waiting for success toast');
        
        try {
            // Wait for success toast (longer timeout for slow server)
            await this.locators.successToast.waitFor({ 
                state: 'visible', 
                timeout: 45000 
            });
            
            // Extract toast message
            const message = await this.locators.successToast
                .locator('.oxd-text')
                .first()
                .textContent()
                .catch(() => 'Success');
            
            this.logger.pass(`Success toast displayed: "${message}"`);
            return message;
            
        } catch (error) {
            // Fallback: Check if already redirected (toast may have disappeared)
            const currentUrl = this.getCurrentURL();
            if (currentUrl.includes('/pim/viewPersonalDetails/')) {
                this.logger.pass('Already redirected to profile - save successful');
                return 'Success (redirected)';
            }
            
            // Check for error toast
            const errorVisible = await this.locators.errorToast
                .isVisible({ timeout: 3000 })
                .catch(() => false);
            
            if (errorVisible) {
                const errorMsg = await this.locators.errorToast
                    .locator('.oxd-text')
                    .first()
                    .textContent()
                    .catch(() => 'Unknown error');
                
                this.logger.fail(`Error toast displayed: "${errorMsg}"`);
                await this.takeScreenshot(`error-toast-${Date.now()}`);
                throw new Error(`Save failed: ${errorMsg}`);
            }
            
            // Neither success nor error - re-throw original timeout
            throw error;
        }
    }

    /**
     * Wait for redirect to employee profile page after save
     * Confirms successful employee creation
     * 
     * @param {number} timeout - Maximum wait time in milliseconds
     */
    async waitForEmployeeProfileRedirect(timeout = 30000) {
        this.logger.step('Waiting for redirect to employee profile');
        
        await this.page.waitForURL(
            url => url.pathname.includes('/pim/viewPersonalDetails/empNumber/'),
            { timeout }
        );
        
        this.logger.pass('Redirected to employee profile page successfully');
    }

    /**
     * Complete employee creation flow
     * 
     * @param {Object} employeeData - Employee basic info
     * @param {string} employeeData.firstName - First name
     * @param {string} employeeData.middleName - Middle name
     * @param {string} employeeData.lastName - Last name
     * @param {string} imagePath - Path to employee photo
     * @param {Object} loginData - Login credentials
     * @param {string} loginData.username - Login username
     * @param {string} loginData.password - Login password
     * @param {string} loginData.status - Account status (Enabled/Disabled)
     * @returns {Promise<string>} Generated Employee ID
     */
    async addEmployee(employeeData, imagePath, loginData) {
        this.logger.startTimer('Add Employee Flow');

        this.logger.step('Filling Employee basic information');
        await this.fillFirstName(employeeData.firstName);
        await this.fillMiddleName(employeeData.middleName);
        await this.fillLastName(employeeData.lastName);

        this.logger.step('Generating and setting employee ID');
        const employeeId = this.generateUniqueEmployeeId();
        await this.setEmployeeId(employeeId);

        this.logger.step('Uploading Employee photograph');
        await this.uploadPhoto(imagePath);

        this.logger.step('Enabling login details section');
        await this.enableCreateLoginDetails();

        this.logger.step('Filling login credentials');
        await this.fillLoginUsername(loginData.username);
        await this.fillPassword(loginData.password);
        await this.fillConfirmPassword(loginData.password);
        await this.selectStatus(loginData.status);

        await this.clickSave();
        await this.waitForSuccessToast();

        this.logger.step('Verifying redirect to employee profile');        
        // Verify redirect to profile (if not already there)
        const currentUrl = this.getCurrentURL();
        if (!currentUrl.includes('/pim/viewPersonalDetails/')) {
            await this.waitForEmployeeProfileRedirect();
        }

        this.logger.endTimer('Add Employee Flow');
        this.logger.pass(`Employee added successfully. ID: ${employeeId}`);

        return employeeId;
    }
}