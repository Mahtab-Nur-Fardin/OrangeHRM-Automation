import BasePage from './BasePage.js';

/**
 * PersonalDetailsPage - Page Object for Employee Personal Details 
 * Features calendar picker with automatic fallback to manual entry
 * 
 * @extends BasePage
 */
export default class PersonalDetailsPage extends BasePage {
    /**
     * Constructor - Initialize all locators
     * @param {import('@playwright/test').Page} page - Playwright page object
     */
    constructor(page) {
        super(page);

        this.locators = {
            personalDetailsHeading: page.getByRole('heading', { name: 'Personal Details' }),
            licenseNumberInput: page
                .locator('.oxd-input-group')
                .filter({ has: page.locator('label', { hasText: "Driver's License Number" }) })
                .locator('input.oxd-input'),
            licenseExpiryDateInput: page.getByRole('textbox', { name: 'yyyy-dd-mm' }).first(),
            licenseExpiryCalendarIcon: page.locator('.oxd-icon.bi-calendar').first(),
            dobDateInput: page.getByRole('textbox', { name: 'yyyy-dd-mm' }).nth(1),
            dobCalendarIcon: page.locator('.oxd-date-input .oxd-icon').nth(1),
            calendarWrapper: page.locator('.oxd-calendar-wrapper'),
            nationalityDropdown: page.locator('.oxd-select-text').nth(0),
            maritalStatusDropdown: page.locator('.oxd-select-text').nth(1),
            genderMaleRadio: page.locator('.oxd-radio-input').first(),
            genderFemaleRadio: page.locator('.oxd-radio-input').nth(1),
            saveButton: page.getByRole('button', { name: 'Save' }).first(),
            successToast: page.locator('.oxd-toast--success')
                .filter({ hasText: /successfully updated/i })
        };
    }
    /**
     * Verify Personal Details page is loaded
     * @returns {Promise<boolean>} True if page is loaded
     */
    async isPersonalDetailsPageLoaded() {
        return await this.isVisible(this.locators.personalDetailsHeading, 20000);
    }

    /**
     * Verify employee name is displayed in the page heading
     * @param {string} firstName - Employee's first name
     * @param {string} lastName - Employee's last name
     * @returns {Promise<boolean>} True if name matches
     */
    async verifyEmployeeName(firstName, lastName) {
        const expectedName = `${firstName} ${lastName}`;
        this.logger.step(`Verifying employee name on profile: ${expectedName}`);

        const nameHeading = this.page.getByRole('heading', {
            name: new RegExp(`${firstName}.*${lastName}`)
        });

        const visible = await this.isVisible(nameHeading, 10000);

        if (visible) {
            this.logger.pass(`Employee name verified: ${expectedName}`);
        }
        else {
            this.logger.fail(`Employee name Not found: ${expectedName}`);
            await this.takeScreenshot(`employee-name-mismatch-${Date.now()}`);

        }
        return visible;
    }
    /**
     * Fill driver's license number
     * @param {string} licenseNumber - License number
     */
    async fillLicenseNumber(licenseNumber) {
        this.logger.step('Filling driver\'s license number');
        await this.fill(this.locators.licenseNumberInput, licenseNumber);
        this.logger.pass('Successfully filled driver\'s license number');

    }

    /**
     * Select license expiry date
     * Primary: Calendar picker | Fallback: Manual input
     * 
     * @param {string} year - Year (e.g., '2026')
     * @param {string} month - Month name or number (e.g., 'December' or '12')
     * @param {string} day - Day (e.g., '30')
     */
    async selectLicenseExpiryDate(year, month, day) {
        this.logger.step(`Selecting license expiry date: ${year}-${month}-${day}`);

        try {
            // Primary: Use calendar picker
            await this.selectDateUsingCalendar(
                this.locators.licenseExpiryCalendarIcon,
                year,
                month,
                day
            );
            this.logger.pass(`License expiry date selected via calendar: ${year}-${month}-${day}`);

        } catch (error) {
            // Fallback: Manual input
            this.logger.warn('Calendar picker failed, using manual date input');
            await this.enterDateManually(
                this.locators.licenseExpiryDateInput,
                year,
                month,
                day
            );
            this.logger.pass(`License expiry date entered manually: ${year}-${month}-${day}`);
        }
    }

    /**
     * Select nationality from dropdown
     * @param {string} nationality - Nationality (e.g., 'Bangladeshi')
     */
    async selectNationality(nationality) {
        this.logger.step(`Selecting nationality: ${nationality}`);

        await this.click(this.locators.nationalityDropdown);

        const option = this.page.getByRole('option', { name: nationality });
        await this.click(option);  // click() handles waiting internally

        this.logger.pass(`Nationality selected: ${nationality}`);
    }

    /**
     * Select marital status from dropdown
     * @param {string} status - Marital status (e.g., 'Single', 'Married')
     */
    async selectMaritalStatus(status) {
        this.logger.step(`Selecting marital status: ${status}`);

        await this.click(this.locators.maritalStatusDropdown);

        const option = this.page.getByRole('option', { name: status });
        await this.click(option);

        this.logger.pass(`Marital status selected: ${status}`);
    }

    /**
     * Select date of birth
     * Primary: Calendar picker | Fallback: Manual input
     * 
     * @param {string} year - Year (e.g., '1998')
     * @param {string} month - Month name or number (e.g., 'May' or '05')
     * @param {string} day - Day (e.g., '6')
     */
    async selectDateOfBirth(year, month, day) {
        this.logger.step(`Selecting date of birth: ${year}-${month}-${day}`);

        try {
            // Primary: Use calendar picker
            await this.selectDateUsingCalendar(
                this.locators.dobCalendarIcon,
                year,
                month,
                day
            );
            this.logger.pass(`Date of birth selected via calendar: ${year}-${month}-${day}`);

        } catch (error) {
            // Fallback: Manual input
            this.logger.warn('Calendar picker failed, using manual date input');
            await this.enterDateManually(
                this.locators.dobDateInput,
                year,
                month,
                day
            );
            this.logger.pass(`Date of birth entered manually: ${year}-${month}-${day}`);
        }
    }

    /**
     * Select gender via radio button
     * @param {string} gender - 'Male' or 'Female'
     */
    async selectGender(gender) {
        this.logger.step(`Selecting gender: ${gender}`);

        const radio = gender.toLowerCase() === 'male'
            ? this.locators.genderMaleRadio
            : this.locators.genderFemaleRadio;

        await this.click(radio);
        this.logger.pass(`Gender selected: ${gender}`);
    }

    /**
     * Click Save button
     */
    async clickSave() {
        await this.click(this.locators.saveButton);
    }

    async waitForSuccessToast() {
        this.logger.step('Waiting for success toast');
        await this.waitForElement(this.locators.successToast, 15000);
        this.logger.pass('Personal details saved successfully');

        this.logger.step('Waiting for form to reload...');

        try {
            // Wait for network to be idle
            await this.page.waitForLoadState('networkidle', { timeout: 10000 });

            // Verify form is re-rendered by checking key input exists
            await this.waitForElement(this.locators.licenseNumberInput, 5000);

            this.logger.pass('Form reloaded and ready for verification');
        } catch (error) {
            this.logger.warn('Page may still be loading, proceeding with verification...');
        }
    }

    /**
     * Select date using calendar picker
     * Handles year, month, day selection with dynamic waiting
     * 
     * @private
     * @param {Locator} calendarIcon - Calendar icon locator
     * @param {string} year - Year to select
     * @param {string} month - Month to select
     * @param {string} day - Day to select
     * @throws {Error} If calendar interaction fails (caught by caller for fallback)
     */
    async selectDateUsingCalendar(calendarIcon, year, month, day) {
        this.logger.step('Opening calendar');
        await this.click(calendarIcon);

        const calendar = this.locators.calendarWrapper;
        await this.waitForElement(calendar, 5000);

        this.logger.debug('Calendar opened successfully');

        this.logger.debug(`Selecting year: ${year}`);
        const yearDropdownIcon = calendar.locator('.oxd-calendar-selector-year-selected .oxd-icon');
        await this.click(yearDropdownIcon);

        const yearOption = this.page.getByRole('menu').getByText(year, { exact: true });
        await this.click(yearOption);

        this.logger.debug(`Selecting month: ${month}`);
        const monthDropdownIcon = calendar.locator('.oxd-calendar-selector-month-selected .oxd-icon');
        await this.click(monthDropdownIcon);

        const monthOption = this.page.getByRole('menu').getByText(month, { exact: true });
        await this.click(monthOption);

        this.logger.debug(`Selecting day: ${day}`);
        // Try multiple strategies for day selection
        let dayOption = calendar.getByText(day, { exact: true });

        // Fallback if first strategy doesn't find the day
        if (!await dayOption.isVisible({ timeout: 2000 }).catch(() => false)) {
            dayOption = calendar.locator('div').filter({ hasText: new RegExp(`^${day}$`) }).first();
        }

        await this.click(dayOption);

        this.logger.pass(`Date selected via calendar: ${year}-${month}-${day}`);
    }

    /**
     * Enter date manually into date input field
     * Uses formatDateForOrangeHRM for consistent formatting
     * 
     * @private
     * @param {Locator} dateInput - Date input field locator
     * @param {string} year - Year
     * @param {string} month - Month name or number
     * @param {string} day - Day
     */
    async enterDateManually(dateInput, year, month, day) {
        const formattedDate = this.formatDateForOrangeHRM(year, month, day);

        this.logger.step(`Entering date manually: ${formattedDate}`);
        await this.fill(dateInput, formattedDate);
    }

    /**
     * Format date for OrangeHRM (yyyy-dd-mm format)
     * Handles both month names and numbers
     * 
     * @private
     * @param {string} year - Year (e.g., '2026')
     * @param {string} month - Month name or number (e.g., 'December' or '12')
     * @param {string} day - Day (e.g., '30')
     * @returns {string} Formatted date (e.g., '2026-30-12')
     */
    formatDateForOrangeHRM(year, month, day) {
        const monthMap = {
            'january': '01', 'february': '02', 'march': '03', 'april': '04',
            'may': '05', 'june': '06', 'july': '07', 'august': '08',
            'september': '09', 'october': '10', 'november': '11', 'december': '12'
        };

        let monthNum = month;
        if (isNaN(month)) {
            monthNum = monthMap[month.toLowerCase()] || month;
        }

        const paddedDay = String(day).padStart(2, '0');
        const paddedMonth = String(monthNum).padStart(2, '0');

        return `${year}-${paddedDay}-${paddedMonth}`;
    }

    /**
     * Fill all personal details, save, and verify persistence
     * 
     *     
     * @param {Object} personalDetails - Personal details data
     * @param {string} personalDetails.licenseNumber - Driver's license number
     * @param {Object} personalDetails.licenseExpiry - {year, month, day}
     * @param {string} personalDetails.nationality - Nationality
     * @param {string} personalDetails.maritalStatus - Marital status
     * @param {Object} personalDetails.dateOfBirth - {year, month, day}
     * @param {string} personalDetails.gender - Gender ('Male' or 'Female')
     * @returns {Promise<Object>} Verification results
     */
    async fillAndSavePersonalDetails(personalDetails) {
        this.logger.startTimer('Personal Details Flow');

        this.logger.info('Input Data Snapshot:', JSON.stringify(personalDetails, null, 2));

        try {
            await this.fillLicenseNumber(personalDetails.licenseNumber);

            await this.selectLicenseExpiryDate(
                personalDetails.licenseExpiry.year,
                personalDetails.licenseExpiry.month,
                personalDetails.licenseExpiry.day
            );

            await this.selectNationality(personalDetails.nationality);
            await this.selectMaritalStatus(personalDetails.maritalStatus);

            await this.selectDateOfBirth(
                personalDetails.dateOfBirth.year,
                personalDetails.dateOfBirth.month,
                personalDetails.dateOfBirth.day
            );

            await this.selectGender(personalDetails.gender);

            this.logger.step('Submitting Personal Details form');

            await this.clickSave();
            await this.waitForSuccessToast();

            this.logger.step('Verifying persisted data');

            const verificationResults = await this.verifyPersonalDetailsPersisted(personalDetails);

            if (verificationResults.allPassed) {
                this.logger.pass('All personal details persisted correctly');
            } else {
                this.logger.warn('Data mismatch detected in persisted values');
            }

            return verificationResults;

        } catch (error) {
            this.logger.fail('Personal Details flow failed', error);
            await this.takeScreenshot(`personal-details-flow-error-${Date.now()}`);
            throw error;
        } finally {
            this.logger.endTimer('Personal Details Flow');
        }
    }

    /**
     * Get fresh locators to avoid stale references after page reload
     * Playwright locators are "live" - they re-query when used
     * 
     * @private
     * @returns {Object} Fresh locator references
     */
    _getVerificationLocators() {
        return {
            licenseNumberInput: this.page
                .locator('.oxd-input-group')
                .filter({ has: this.page.locator('label', { hasText: "Driver's License Number" }) })
                .locator('input.oxd-input'),
            licenseExpiryDateInput: this.page.getByRole('textbox', { name: 'yyyy-dd-mm' }).first(),
            nationalityDropdown: this.page.locator('.oxd-select-text').nth(0),
            maritalStatusDropdown: this.page.locator('.oxd-select-text').nth(1),
            dobDateInput: this.page.getByRole('textbox', { name: 'yyyy-dd-mm' }).nth(1),
            genderMaleRadio: this.page.locator('.oxd-radio-input').first(),
            genderFemaleRadio: this.page.locator('.oxd-radio-input').nth(1)
        };
    }

    /**
     * Normalize value for comparison (handles type/case/whitespace)
     * @private
     * @param {*} value - Value to normalize
     * @returns {string} Normalized string
     */
    _normalizeValue(value) {
        if (value === null || value === undefined) return '';
        return String(value).trim().toLowerCase();
    }

    /**
     * Get comparison functions for different field types
     * @private
     * @returns {Object} Comparator functions
     */
    _getComparators() {
        return {
            exact: (actual, expected) =>
                this._normalizeValue(actual) === this._normalizeValue(expected),
            contains: (actual, expected) =>
                this._normalizeValue(actual).includes(this._normalizeValue(expected))
        };
    }

    /**
     * Verify single field and update results object
     * @private
     * @param {Object} results - Results object to update
     * @param {string} fieldName - Field name for logging
     * @param {*} actualValue - Actual value from page
     * @param {*} expectedValue - Expected value
     * @param {string} comparator - Comparison type ('exact' or 'contains')
     * @returns {boolean} True if field passed
     */
    _verifyField(results, fieldName, actualValue, expectedValue, comparator = 'exact') {
        const comparators = this._getComparators();
        const actual = typeof actualValue === 'string' ? actualValue.trim() : actualValue;
        const passed = comparators[comparator](actual, expectedValue);

        // Store result
        results.fields[fieldName] = {
            expected: expectedValue,
            actual,
            passed
        };

        // Log result
        if (!passed) {
            results.allPassed = false;
            this.logger.fail(`${fieldName} mismatch: expected "${expectedValue}", got "${actual}"`);
        } else {
            this.logger.pass(`${fieldName} verified: ${actual}`);
        }

        return passed;
    }

    /**
     * Get verification configuration for all fields
     * Configuration-driven approach for easy maintenance
     * 
     * @private
     * @param {Object} expectedDetails - Expected values
     * @returns {Array} Field verification configurations
     */
    _getFieldVerificationConfig(expectedDetails) {
        const locators = this._getVerificationLocators();

        return [
            {
                name: 'License Number',
                getValue: () => this.getInputValue(locators.licenseNumberInput),
                expected: expectedDetails.licenseNumber,
                comparator: 'exact'
            },
            {
                name: 'License Expiry',
                getValue: () => this.getInputValue(locators.licenseExpiryDateInput),
                expected: this.formatDateForOrangeHRM(
                    expectedDetails.licenseExpiry.year,
                    expectedDetails.licenseExpiry.month,
                    expectedDetails.licenseExpiry.day
                ),
                comparator: 'exact'
            },
            {
                name: 'Nationality',
                getValue: () => this.getTextContent(locators.nationalityDropdown),
                expected: expectedDetails.nationality,
                comparator: 'contains'
            },
            {
                name: 'Marital Status',
                getValue: () => this.getTextContent(locators.maritalStatusDropdown),
                expected: expectedDetails.maritalStatus,
                comparator: 'contains'
            },
            {
                name: 'Date of Birth',
                getValue: () => this.getInputValue(locators.dobDateInput),
                expected: this.formatDateForOrangeHRM(
                    expectedDetails.dateOfBirth.year,
                    expectedDetails.dateOfBirth.month,
                    expectedDetails.dateOfBirth.day
                ),
                comparator: 'exact'
            },
            {
                name: 'Gender',
                getValue: async () => {
                    const maleChecked = await this.isChecked(locators.genderMaleRadio);
                    const femaleChecked = await this.isChecked(locators.genderFemaleRadio);
                    return maleChecked ? 'Male' : (femaleChecked ? 'Female' : 'None');
                },
                expected: expectedDetails.gender,
                comparator: 'exact'
            }
        ];
    }

    /**
     * Verify all personal details were saved correctly
     * Reads back values from form and compares with expected
     * Uses configuration-driven approach for maintainability
     * 
     * @param {Object} expectedDetails - Expected values that were entered
     * @returns {Promise<Object>} Verification results {allPassed, fields}
     */
    async verifyPersonalDetailsPersisted(expectedDetails) {
        this.logger.step('Verifying all personal details were persisted correctly');

        const results = {
            allPassed: true,
            fields: {}
        };

        try {
            // Get verification configuration for all fields
            const fieldConfigs = this._getFieldVerificationConfig(expectedDetails);

            // Verify each field
            for (const config of fieldConfigs) {
                const actualValue = await config.getValue();
                this._verifyField(
                    results,
                    config.name,
                    actualValue,
                    config.expected,
                    config.comparator
                );
            }

            // Log final summary
            if (results.allPassed) {
                this.logger.pass('All personal details verified - data persisted correctly');
            } else {
                this.logger.warn('Some personal details did not match expected values');
            }

        } catch (error) {
            this.logger.fail('Failed to verify personal details', error);
            results.allPassed = false;
        }

        return results;
    }

}