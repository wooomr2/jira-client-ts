import ExcelJS from 'exceljs'
import { JiraIssue } from '../types'

export default class ExcelService {
  /**
   * Jira 이슈 데이터를 Excel 버퍼로 변환
   */
  static async createExcelFromIssues(issues: JiraIssue[]): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook()

    const buffer = await workbook.xlsx.writeBuffer()
    return Buffer.from(buffer)
  }
}
