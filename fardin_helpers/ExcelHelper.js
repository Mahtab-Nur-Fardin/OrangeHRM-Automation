import XLSX from 'xlsx';
import logger from './loggers.js';
import fs from 'fs';
import path from 'path';

/**
 * ExcelHelper - Excel Utility for Test Automation
 * Read single row or all rows from any sheet
 * Write/update individual cells or entire rows
 * Validation of sheet existence and data ranges
 * Automatic workbook reload for data consistency
 * Detailed error messages for debugging
 * 
 */
export default class ExcelHelper {
    /**
     * Initialize Excel Helper with file path
     * @param {string} filePath - Absolute or relative path to Excel file
     * @throws {Error} If file does not exist
     */
    constructor(filePath) {
        this.filePath = path.resolve(filePath);
        this.workbook = null;

        // Validate file existence
        if (!fs.existsSync(this.filePath)) {
            const error = new Error(`Excel file not found: ${this.filePath}`);
            logger.fail('ExcelHelper initialization failed', error);
            throw error;
        }

        logger.info(`ExcelHelper initialized with file: ${this.filePath}`);
    }

    /**
     * Load workbook from file
     * Always reloads to ensure data consistency across operations
     * @private
     * @throws {Error} If workbook cannot be loaded
     */
    _loadWorkbook() {
        try {
            this.workbook = XLSX.readFile(this.filePath);
            logger.debug(`Workbook loaded: ${this.workbook.SheetNames.length} sheet(s) found`);
        } catch (error) {
            logger.fail('Failed to load Excel workbook', error);
            throw new Error(`Failed to load workbook from ${this.filePath}: ${error.message}`);
        }
    }

    /**
     * Save workbook to file
     * `@private
     * @throws {Error} If workbook cannot be saved
     */
    _saveWorkbook() {
        try {
            XLSX.writeFile(this.workbook, this.filePath);
            logger.debug('Workbook saved successfully');
        } catch (error) {
            logger.fail('Failed to save Excel workbook', error);
            throw new Error(`Failed to save workbook to ${this.filePath}: ${error.message}`);
        }
    }

    /**
     * Validate sheet exists in workbook
     * @private
     * @param {string} sheetName - Sheet name to validate
     * @throws {Error} If sheet does not exist
     */
    _validateSheetExists(sheetName) {
        if (!this.workbook.SheetNames.includes(sheetName)) {
            const available = this.workbook.SheetNames.join(', ');
            throw new Error(
                `Sheet '${sheetName}' not found. Available sheets: ${available}`
            );
        }
    }

    /**
     * Determine cell type from value
     * @private
     * @param {*} value - Value to check
     * @returns {string} Cell type ('s' string, 'n' number, 'b' boolean)
     */
    _getCellType(value) {
        if (typeof value === 'number') return 'n';
        if (typeof value === 'boolean') return 'b';
        if (value instanceof Date) return 'd';
        return 's'; // default to string
    }

    /**
     * Get column letter from column name by reading headers
     * @private
     * @param {Object} sheet - Sheet object
     * @param {string} columnName - Column header name
     * @returns {number} Column index (0-based)
     * @throws {Error} If column not found
     */
    _getColumnIndex(sheet, columnName) {
        const range = XLSX.utils.decode_range(sheet['!ref']);

        // Read header row (row 0)
        for (let col = range.s.c; col <= range.e.c; col++) {
            const cellAddress = XLSX.utils.encode_cell({ r: 0, c: col });
            const cell = sheet[cellAddress];

            if (cell && cell.v && cell.v.toString().trim() === columnName.trim()) {
                return col;
            }
        }

        throw new Error(`Column '${columnName}' not found in sheet`);
    }

    /**
     * Get all sheet names in the workbook
     * @returns {string[]} Array of sheet names
     * @example
     * const sheets = excel.getSheetNames();
     * // Returns: ['LoginData', 'EmployeeData', ...]
     */
    getSheetNames() {
        try {
            this._loadWorkbook();
            const sheets = this.workbook.SheetNames;
            logger.info(`Found ${sheets.length} sheet(s): ${sheets.join(', ')}`);
            return sheets;
        } catch (error) {
            logger.fail('Failed to get sheet names', error);
            throw error;
        }
    }

    /**
     * Read data from specific row in a sheet
     * Row indexing: 1-based (row 1 = first data row after header)
     * @param {string} sheetName - Name of the sheet
     * @param {number} rowIndex - Row number (1-based, 1 = first data row)
     * @returns {Object} Row data as key-value pairs (column name: value)
     * @throws {Error} If sheet not found or row out of range
     * @example
     * const data = excel.readRow('EmployeeData', 1);
     * // Returns: { FirstName: 'John', LastName: 'Doe', ... }
     */
    readRow(sheetName, rowIndex = 1) {
        try {
            logger.step(`Reading row ${rowIndex} from sheet: ${sheetName}`);

            this._loadWorkbook();
            this._validateSheetExists(sheetName);

            const sheet = this.workbook.Sheets[sheetName];

            // Convert sheet to JSON (array of objects, headers as keys)
            const data = XLSX.utils.sheet_to_json(sheet);

            if (data.length === 0) {
                throw new Error(`Sheet '${sheetName}' has no data rows`);
            }

            // Convert 1-based rowIndex to 0-based array index
            const arrayIndex = rowIndex - 1;

            if (arrayIndex < 0 || arrayIndex >= data.length) {
                throw new Error(
                    `Row ${rowIndex} out of range. Sheet has ${data.length} data row(s)`
                );
            }

            const rowData = data[arrayIndex];
            logger.pass(`Successfully read row ${rowIndex} from ${sheetName}`);
            logger.data(`Row ${rowIndex} data`, rowData);

            return rowData;

        } catch (error) {
            logger.fail(`Failed to read row ${rowIndex} from ${sheetName}`, error);
            throw error;
        }
    }

    /**
     * Read all data rows from a sheet
     * @param {string} sheetName - Name of the sheet
     * @returns {Object[]} Array of row objects
     * @throws {Error} If sheet not found
     * @example
     * const allData = excel.readAllRows('EmployeeData');
     * // Returns: [{ FirstName: 'John', ... }, { FirstName: 'Jane', ... }]
     */
    readAllRows(sheetName) {
        try {
            logger.step(`Reading all rows from sheet: ${sheetName}`);

            this._loadWorkbook();
            this._validateSheetExists(sheetName);

            const sheet = this.workbook.Sheets[sheetName];
            const data = XLSX.utils.sheet_to_json(sheet);

            logger.pass(`Successfully read ${data.length} row(s) from ${sheetName}`);
            return data;

        } catch (error) {
            logger.fail(`Failed to read all rows from ${sheetName}`, error);
            throw error;
        }
    }

    /**
     * Read specific column from all rows
     * @param {string} sheetName - Sheet name
     * @param {string} columnName - Column header name
     * @returns {Array} Array of values from that column
     * @throws {Error} If sheet or column not found
     * @example
     * const ids = excel.readColumn('EmployeeData', 'EmployeeID');
     * // Returns: ['EMP001', 'EMP002', ...]
     */
    readColumn(sheetName, columnName) {
        try {
            logger.step(`Reading column '${columnName}' from sheet: ${sheetName}`);

            const allRows = this.readAllRows(sheetName);

            // Validate column exists in first row
            if (allRows.length > 0 && !(columnName in allRows[0])) {
                const availableColumns = Object.keys(allRows[0]).join(', ');
                throw new Error(
                    `Column '${columnName}' not found. Available: ${availableColumns}`
                );
            }

            const columnValues = allRows.map(row => row[columnName]);
            logger.pass(`Read ${columnValues.length} value(s) from column '${columnName}'`);

            return columnValues;

        } catch (error) {
            logger.fail(`Failed to read column '${columnName}' from ${sheetName}`, error);
            throw error;
        }
    }

    /**
     * Write value to specific cell
     * @param {string} sheetName - Sheet name
     * @param {number} rowIndex - Row number (1-based, 1 = first data row)
     * @param {string} columnName - Column header name
     * @param {*} value - Value to write
     * @throws {Error} If sheet or column not found, or row out of range
     * @example
     * excel.writeCell('EmployeeData', 1, 'EmployeeID', 'EMP12345');
     */
    writeCell(sheetName, rowIndex, columnName, value) {
        try {
            logger.step(
                `Writing to ${sheetName}[${rowIndex}]['${columnName}']: "${value}"`
            );

            this._loadWorkbook();
            this._validateSheetExists(sheetName);

            const sheet = this.workbook.Sheets[sheetName];

            // Get column index from header
            const colIndex = this._getColumnIndex(sheet, columnName);

            // Calculate Excel row (rowIndex 1 = Excel row 2, since row 1 is header)
            const excelRow = rowIndex; // Keep as is - xlsx handles 0-based internally

            // Create cell address (row is 0-based in encode_cell)
            const cellAddress = XLSX.utils.encode_cell({ r: excelRow, c: colIndex });

            // Write value with proper type
            sheet[cellAddress] = {
                v: value,
                t: this._getCellType(value)
            };

            // Update range if needed
            const range = XLSX.utils.decode_range(sheet['!ref']);
            if (excelRow > range.e.r) {
                range.e.r = excelRow;
                sheet['!ref'] = XLSX.utils.encode_range(range);
            }

            this._saveWorkbook();
            logger.pass(
                `Successfully wrote "${value}" to ${sheetName}[${rowIndex}]['${columnName}']`
            );

        } catch (error) {
            logger.fail(
                `Failed to write to ${sheetName}[${rowIndex}]['${columnName}']`,
                error
            );
            throw error;
        }
    }

    /**
     * Update multiple cells in a row
     * @param {string} sheetName - Sheet name
     * @param {number} rowIndex - Row number (1-based)
     * @param {Object} rowData - Key-value pairs to update (column name: value)
     * @throws {Error} If any write operation fails
     * @example
     * excel.updateRow('EmployeeData', 1, {
     *   EmployeeID: 'EMP001',
     *   FirstName: 'John'
     * });
     */
    updateRow(sheetName, rowIndex, rowData) {
        try {
            logger.step(`Updating row ${rowIndex} in sheet: ${sheetName}`);
            logger.data('Update data', rowData);

            let updateCount = 0;
            for (const [columnName, value] of Object.entries(rowData)) {
                this.writeCell(sheetName, rowIndex, columnName, value);
                updateCount++;
            }

            logger.pass(
                `Successfully updated ${updateCount} cell(s) in row ${rowIndex}`
            );

        } catch (error) {
            logger.fail(`Failed to update row ${rowIndex} in ${sheetName}`, error);
            throw error;
        }
    }

    /**
     * Check if a value exists in a specific column
     * @param {string} sheetName - Sheet name
     * @param {string} columnName - Column name
     * @param {*} value - Value to search for
     * @returns {boolean} True if value exists
     * @example
     * const exists = excel.valueExistsInColumn('EmployeeData', 'EmployeeID', 'EMP001');
     */
    valueExistsInColumn(sheetName, columnName, value) {
        try {
            const columnValues = this.readColumn(sheetName, columnName);
            const exists = columnValues.includes(value);

            logger.info(
                `Value "${value}" ${exists ? 'exists' : 'does not exist'} in ${sheetName}['${columnName}']`
            );

            return exists;

        } catch (error) {
            logger.warn('Failed to check if value exists in column', error);
            return false;
        }
    }

    /**
     * Get row count (excluding header)
     * @param {string} sheetName - Sheet name
     * @returns {number} Number of data rows
     * @example
     * const count = excel.getRowCount('EmployeeData');
     */
    getRowCount(sheetName) {
        try {
            const allRows = this.readAllRows(sheetName);
            const count = allRows.length;
            logger.info(`Sheet '${sheetName}' has ${count} data row(s)`);
            return count;
        } catch (error) {
            logger.fail(`Failed to get row count for ${sheetName}`, error);
            throw error;
        }
    }

    /**
     * Get column names (headers) from a sheet
     * @param {string} sheetName - Sheet name
     * @returns {string[]} Array of column names
     * @example
     * const columns = excel.getColumnNames('EmployeeData');
     * // Returns: ['FirstName', 'LastName', 'EmployeeID']
     */
    getColumnNames(sheetName) {
        try {
            this._loadWorkbook();
            this._validateSheetExists(sheetName);

            const sheet = this.workbook.Sheets[sheetName];
            const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

            if (data.length === 0) {
                throw new Error(`Sheet '${sheetName}' is empty`);
            }

            const headers = data[0];
            logger.info(`Columns in '${sheetName}': ${headers.join(', ')}`);

            return headers;

        } catch (error) {
            logger.fail(`Failed to get column names from ${sheetName}`, error);
            throw error;
        }
    }

    /**
     * Clear all data from a sheet (keeps headers)
     * USE WITH CAUTION - This is destructive
     * @param {string} sheetName - Sheet name
     * @example
     * excel.clearSheetData('TestResults'); // Clears all data, keeps headers
     */
    clearSheetData(sheetName) {
        try {
            logger.warn(`Clearing all data from sheet: ${sheetName}`);

            this._loadWorkbook();
            this._validateSheetExists(sheetName);

            const sheet = this.workbook.Sheets[sheetName];
            const headers = this.getColumnNames(sheetName);

            // Create new sheet with only headers
            const newSheet = XLSX.utils.aoa_to_sheet([headers]);
            this.workbook.Sheets[sheetName] = newSheet;

            this._saveWorkbook();
            logger.pass(`Cleared all data from ${sheetName} (headers preserved)`);

        } catch (error) {
            logger.fail(`Failed to clear data from ${sheetName}`, error);
            throw error;
        }
    }

    /**
 * Read personal details with structured date parsing
 * @param {string} sheetName
 * @param {number} rowIndex
 * @returns {Object} Structured personal details
 */
    readPersonalDetails(sheetName, rowIndex) {
        const data = this.readRow(sheetName, rowIndex);

        return {
            licenseNumber: data.License,
            licenseExpiry: {
                year: data.LicenseExpiryYear,
                month: data.LicenseExpiryMonth,
                day: data.LicenseExpiryDay
            },
            nationality: data.Nationality,
            maritalStatus: data.MaritalStatus,
            dateOfBirth: {
                year: data.DOBYear,
                month: data.DOBMonth,
                day: data.DOBDay
            },
            gender: data.Gender
        };
    }
}