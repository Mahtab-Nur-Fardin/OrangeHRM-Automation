import { test, expect } from '../../fardin_fixtures/loginFixture.js';
import PIMPage from '../../pages/fardin_pages/PIMPage.js';
import AddEmployeePage from '../../pages/fardin_pages/AddEmployeePage.js';
import PersonalDetailsPage from '../../pages/fardin_pages/PersonalDetailsPage';
import logger from '../../fardin_helpers/loggers.js';


test.describe('Multi Step Employee Onboarding with dynamic navigation', () => {
    let pimPage;
    let addEmployeePage;
    let personalDetailsPage;

    test.beforeEach(async ({ authenticatedPage }, testInfo) => {
        logger.testStart(testInfo.title);

        // Initialize page objects with authenticated page
        pimPage = new PIMPage(authenticatedPage);
        addEmployeePage = new AddEmployeePage(authenticatedPage);
        personalDetailsPage = new PersonalDetailsPage(authenticatedPage);
    });

    test.afterEach(async ({ authenticatedPage }, testInfo) => {
        if (testInfo.status === 'failed') {
            await authenticatedPage.screenshot({
                path: `test-results/screenshots/failure-${Date.now()}.png`,
                fullPage: true
            });
        }
        const status = testInfo.status === 'passed' ? 'PASSED' : 'FAILED';
        logger.testEnd(status);
    });

    test('Multi-Step Employee Onboarding - Complete Flow', async ({
        authenticatedPage,
        dashboardPage,
        excelHelper
    }) => {
        logger.info('Login completed via fixture');

        logger.step('Loading test data from Excel');
        let employeeData, employeeLoginData, personalDetailsData;

        try {
            // Sheet: EmployeeData - Employee basic details
            employeeData = excelHelper.readRow('EmployeeData', 1);
            logger.pass(`EmployeeData loaded: ${employeeData.FirstName} ${employeeData.MiddleName} ${employeeData.LastName}`);

            // Sheet: EmployeeLoginData - Employee login credentials
            employeeLoginData = excelHelper.readRow('EmployeeLoginData', 1);
            logger.pass(`EmployeeLoginData loaded: Username base - ${employeeLoginData.Username}`);

            // Sheet: PersonalDetails - Additional employee details
            personalDetailsData = excelHelper.readRow('PersonalDetails', 1);
            logger.pass(`PersonalDetails loaded: License ${personalDetailsData.License}`);
        } catch (error) {
            logger.fail('Failed to read test data from Excel', error);
            throw error;
        }

        // Generate unique username to avoid conflicts
        const timestamp = Date.now();
        const uniqueUsername = `${employeeLoginData.Username}.${timestamp}`;
        logger.info(`Generated unique username: ${uniqueUsername}`);

        logger.step('Navigating: Dashboard → PIM → Add Employee');
        
        logger.step('Verify Dashboard loaded from fixture');
        expect(await dashboardPage.isDashboardLoaded()).toBe(true);
        logger.pass('Dashboard verified');

        await dashboardPage.navigateToPIM();
        logger.step('Verify PIM module loaded from fixture');
        expect(await pimPage.isPIMLoaded()).toBe(true);
        logger.pass('PIM module loaded');

        await pimPage.navigateToAddEmployee();
        expect(await addEmployeePage.isAddEmployeePageLoaded()).toBe(true);
        logger.pass('Add Employee page loaded');

        logger.step('Filling employee details from Excel');

        const employeeId = await addEmployeePage.addEmployee(
            // First Name, Middle Name, Last Name from Excel
            {
                firstName: employeeData.FirstName,
                middleName: employeeData.MiddleName,
                lastName: employeeData.LastName
            },
            // Upload employee photograph
            'fardin_test-data/images/employee-photo.jpg',
            // Login credentials from Excel (EmployeeLoginData sheet)
            {
                username: uniqueUsername,
                password: employeeLoginData.Password,
                status: employeeLoginData.Status
            }
        );
        logger.pass('Employee basic details filled from Excel');

        logger.step('Verifying "Personal Details" tab is active');

        expect(await personalDetailsPage.isPersonalDetailsPageLoaded()).toBe(true);
        logger.pass('"Personal Details" tab auto-selected and verified');

        expect(await personalDetailsPage.verifyEmployeeName(
            employeeData.FirstName,
            employeeData.LastName
        )).toBe(true);
        logger.pass(`Employee name verified on profile: ${employeeData.FirstName} ${employeeData.LastName}`);

        logger.step('Filling additional personal details from Excel - PersonalDetails sheet');

        const verificationResults = await personalDetailsPage.fillAndSavePersonalDetails({
            licenseNumber: personalDetailsData.License,
            licenseExpiry: {
                year: personalDetailsData.LicenseExpiryYear,
                month: personalDetailsData.LicenseExpiryMonth,
                day: personalDetailsData.LicenseExpiryDay
            },
            nationality: personalDetailsData.Nationality,
            maritalStatus: personalDetailsData.MaritalStatus,
            dateOfBirth: {
                year: personalDetailsData.DOBYear,
                month: personalDetailsData.DOBMonth,
                day: personalDetailsData.DOBDay
            },
            gender: personalDetailsData.Gender
        });

        logger.step('Verify all data is persisted correctly');

        expect(verificationResults.allPassed).toBe(true);
        logger.pass('All personal details verified successfully');
        

        logger.step(' Write Employee ID back to Excel');

        try {
            excelHelper.writeCell('EmployeeData', 1, 'EmployeeID', employeeId);
            logger.pass(`Employee ID "${employeeId}" written to Excel (EmployeeData sheet)`);

            // Verify it was written correctly
            const updatedEmployeeData = excelHelper.readRow('EmployeeData', 1);
            expect(updatedEmployeeData.EmployeeID).toBe(employeeId);
            logger.pass('Employee ID verified in Excel');

        } catch (error) {
            logger.fail('Failed to write/verify Employee ID in Excel', error);
            throw error;
        }

        logger.pass('COMPLETED SUCCESSFULLY');
        logger.info('');
        logger.info('EMPLOYEE INFORMATION:');
        logger.info(`   Name: ${employeeData.FirstName} ${employeeData.MiddleName} ${employeeData.LastName}`);
        logger.info(`   Employee ID: ${employeeId}`);
        logger.info(`   Username: ${uniqueUsername}`);
        logger.info('');
        logger.info('PERSONAL DETAILS:');
        logger.info(`   License: ${personalDetailsData.License}`);
        logger.info(`   License Expiry: ${personalDetailsData.LicenseExpiryYear}-${personalDetailsData.LicenseExpiryMonth}-${personalDetailsData.LicenseExpiryDay}`);
        logger.info(`   Nationality: ${personalDetailsData.Nationality}`);
        logger.info(`   Marital Status: ${personalDetailsData.MaritalStatus}`);
        logger.info(`   DOB: ${personalDetailsData.DOBYear}-${personalDetailsData.DOBMonth}-${personalDetailsData.DOBDay}`);
        logger.info(`   Gender: ${personalDetailsData.Gender}`);
        logger.info('');
        logger.info('DATA SOURCE:');
        logger.info('   Excel File: test-data/TestData.xlsx');
        logger.info('   Sheets Used: LoginData, EmployeeData, EmployeeLoginData, PersonalDetails');
        logger.info('');
        logger.info('DATA VERIFICATION:');
        logger.info(`   All Fields Persisted: ${verificationResults.allPassed ? 'YES' : 'NO'}`);
        logger.info(`   Employee ID Saved to Excel: YES`);
        logger.info('');
    });
});