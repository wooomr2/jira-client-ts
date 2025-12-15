import { Request, Response } from 'express'
import ExcelService from '../services/excelService'
import jiraService from '../services/jiraService'

export default class ExportController {
  /**
   * JQL로 이슈를 검색하고 Excel로 다운로드
   */
  static async exportByJQL(req: Request, res: Response): Promise<void> {
    try {
      const { jql } = req.body

      if (!jql) {
        res.status(400).json({ error: 'JQL 쿼리가 필요합니다' })
        return
      }

      const { issues } = await jiraService.searchIssues(jql)

      if (issues.length === 0) {
        res.status(404).json({ error: '검색 결과가 없습니다' })
        return
      }

      const excelBuffer = await ExcelService.createExcelFromIssues(issues)

      const filename = `jira-issues-${Date.now()}.xlsx`

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
      res.setHeader('Content-Length', excelBuffer.length)

      // Excel 파일 전송
      res.send(excelBuffer)
    } catch (error) {
      console.error('Excel 내보내기 오류:', error)
      res.status(500).json({ error: 'Excel 파일 생성 실패' })
    }
  }
}
