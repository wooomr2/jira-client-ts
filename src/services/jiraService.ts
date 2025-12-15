import * as fs from 'fs'
import * as path from 'path'
import JiraClient from '../client/jiraClient'
import { config } from '../config'
import { JiraSearchResult } from '../types'

class JiraService {
  private client: JiraClient

  constructor() {
    this.client = new JiraClient({
      protocol: config.jira.protocol as 'http' | 'https',
      host: config.jira.host,
      username: config.jira.username,
      password: config.jira.apiToken,
      apiVersion: config.jira.apiVersion,
      strictSSL: config.jira.strictSSL,
    })
  }

  /**
   * JQL을 사용하여 이슈 검색
   */
  async searchIssues(jql: string, startAt: number = 0, maxResults: number = 100): Promise<JiraSearchResult> {
    try {
      const result = await this.client.searchIssueByJql(jql, {
        startAt,
        maxResults,
        fields: ['*all'],
      })

      // 옵션에 따라 JSON 파일로 저장
      if (process.env.SAVE_JSON_FILE === 'true') {
        const jsonStr = JSON.stringify(result, null, 2)

        const outputDir = path.join(process.cwd(), 'output')
        if (!fs.existsSync(outputDir)) {
          fs.mkdirSync(outputDir, { recursive: true })
        }

        const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
        const filename = `jira-search-result-${timestamp}.json`
        const filepath = path.join(outputDir, filename)

        fs.writeFileSync(filepath, jsonStr, 'utf-8')
        console.log(`JSON 파일 저장 완료: ${filepath}`)
      }

      return result
    } catch (error) {
      console.error('Jira 이슈 검색 오류:', error)
      throw new Error('Jira API 호출 실패')
    }
  }
}

export default new JiraService()
