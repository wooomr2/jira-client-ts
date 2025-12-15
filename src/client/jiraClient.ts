import fetch, { RequestInit, Response } from 'node-fetch'
import { URL } from 'url'
import { JiraApiOptions, JiraSearchResult, SearchOptions, UriOptions } from '../types'

/**
 * Jira API 클라이언트 클래스
 * TypeScript로 작성된 Jira REST API 래퍼
 */
export default class JiraClient {
  private protocol: string
  private host: string
  private port?: string
  private username?: string
  private password?: string
  private apiVersion: string
  private base: string
  private intermediatePath?: string
  private strictSSL: boolean
  private timeout?: number
  private webhookVersion: string
  private bearer?: string

  constructor(options: JiraApiOptions) {
    this.protocol = options.protocol || 'https'
    this.host = options.host
    this.port = options.port
    this.username = options.username
    this.password = options.password
    this.apiVersion = options.apiVersion || '2'
    this.base = options.base || ''
    this.intermediatePath = options.intermediatePath
    this.strictSSL = options.strictSSL !== false
    this.timeout = options.timeout
    this.webhookVersion = options.webhookVersion || '1.0'
    this.bearer = options.bearer
  }

  /**
   * URI 생성
   */
  private makeUri({ pathname, query, intermediatePath }: UriOptions): string {
    const intermediateToUse = intermediatePath || this.intermediatePath || `/rest/api/${this.apiVersion}`
    const basePath = this.base ? `/${this.base}` : ''
    const fullPath = basePath + intermediateToUse + pathname

    const uri = new URL(fullPath, `${this.protocol}://${this.host}${this.port ? `:${this.port}` : ''}`)

    if (query) {
      Object.keys(query).forEach(key => {
        const value = query[key]
        if (value !== undefined && value !== null) {
          if (Array.isArray(value)) {
            uri.searchParams.append(key, value.join(','))
          } else {
            uri.searchParams.append(key, String(value))
          }
        }
      })
    }

    return uri.toString()
  }

  /**
   * 인증 헤더 생성
   */
  private getAuthHeaders(): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    }

    if (this.bearer) {
      headers.Authorization = `Bearer ${this.bearer}`
    } else if (this.username && this.password) {
      const auth = Buffer.from(`${this.username}:${this.password}`).toString('base64')
      headers.Authorization = `Basic ${auth}`
    }

    return headers
  }

  /**
   * HTTP 요청 실행
   */
  private async doRequest(uri: string, options: RequestInit = {}): Promise<any> {
    const headers = this.getAuthHeaders()

    const requestOptions: RequestInit = {
      ...options,
      headers: {
        ...headers,
        ...options.headers,
      },
    }

    if (this.timeout) {
      // node-fetch v2 timeout handling
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), this.timeout)
      requestOptions.signal = controller.signal as any

      try {
        const response = await fetch(uri, requestOptions)
        clearTimeout(timeoutId)
        return await this.handleResponse(response)
      } catch (error: any) {
        clearTimeout(timeoutId)
        if (error.name === 'AbortError') {
          throw new Error(`Request timeout after ${this.timeout}ms`)
        }
        throw error
      }
    }

    const response = await fetch(uri, requestOptions)
    return await this.handleResponse(response)
  }

  /**
   * 응답 처리
   */
  private async handleResponse(response: Response): Promise<any> {
    const contentType = response.headers.get('content-type')

    if (!response.ok) {
      let errorMessage = `HTTP ${response.status}: ${response.statusText}`
      try {
        if (contentType && contentType.includes('application/json')) {
          const errorData = await response.json()
          errorMessage = errorData.errorMessages?.join(', ') || errorData.message || errorMessage
        } else {
          const errorText = await response.text()
          if (errorText) errorMessage = errorText
        }
      } catch (e) {
        // 에러 파싱 실패 시 기본 메시지 사용
      }
      throw new Error(errorMessage)
    }

    // 응답이 204 No Content인 경우
    if (response.status === 204) {
      return null
    }

    if (contentType && contentType.includes('application/json')) {
      return await response.json()
    }

    return await response.text()
  }

  /**
   * JQL을 사용하여 이슈 검색 (Jira API v3)
   * [Jira Doc](https://developer.atlassian.com/cloud/jira/platform/rest/v3/api-group-issue-search/#api-rest-api-3-search-jql-post)
   */
  async searchIssueByJql(jql: string, option: SearchOptions = {}): Promise<JiraSearchResult> {
    const bodyData: Record<string, any> = {
      fieldsByKeys: true,
      jql,
      maxResults: option.maxResults || 50,
      nextPageToken: null,
      properties: [],
      reconcileIssues: [],
    }
    if (option.expand) {
      const expandValue = Array.isArray(option.expand) ? option.expand.join(',') : option.expand
      bodyData.expand = expandValue
    }

    if (option.fields) {
      bodyData.fields = Array.isArray(option.fields) ? option.fields : [option.fields]
    }

    const uri = this.makeUri({
      pathname: '/search/jql',
      intermediatePath: '/rest/api/3',
    })

    console.log('Jira V3 Search URI:', uri)
    console.log('Request Body:', JSON.stringify(bodyData, null, 2))

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(bodyData),
    })
  }

  /**
   * 이슈 조회
   */
  async findIssue(
    issueNumber: string,
    expand?: string,
    fields?: string,
    properties?: string,
    fieldsByKeys?: boolean
  ): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueNumber}`,
      query: {
        expand,
        fields,
        properties,
        fieldsByKeys,
      },
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 프로젝트 조회
   */
  async getProject(project: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/project/${project}`,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 모든 프로젝트 목록 조회
   */
  async listProjects(): Promise<any[]> {
    const uri = this.makeUri({
      pathname: '/project',
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 이슈 생성
   */
  async addNewIssue(issue: any): Promise<any> {
    const uri = this.makeUri({
      pathname: '/issue',
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(issue),
    })
  }

  /**
   * 이슈 업데이트
   */
  async updateIssue(issueId: string, issueUpdate: any, query: Record<string, any> = {}): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}`,
      query,
    })

    return await this.doRequest(uri, {
      method: 'PUT',
      body: JSON.stringify(issueUpdate),
    })
  }

  /**
   * 이슈 삭제
   */
  async deleteIssue(issueId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}`,
    })

    return await this.doRequest(uri, { method: 'DELETE' })
  }

  /**
   * 이슈에 코멘트 추가
   */
  async addComment(issueId: string, comment: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/comment`,
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify({ body: comment }),
    })
  }

  /**
   * 코멘트 목록 조회
   */
  async getComments(issueId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/comment`,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 코멘트 조회
   */
  async getComment(issueId: string, commentId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/comment/${commentId}`,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 코멘트 업데이트
   */
  async updateComment(
    issueId: string,
    commentId: string,
    comment: string,
    options: Record<string, any> = {}
  ): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/comment/${commentId}`,
      query: options,
    })

    return await this.doRequest(uri, {
      method: 'PUT',
      body: JSON.stringify({ body: comment }),
    })
  }

  /**
   * 코멘트 삭제
   */
  async deleteComment(issueId: string, commentId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/comment/${commentId}`,
    })

    return await this.doRequest(uri, { method: 'DELETE' })
  }

  /**
   * 이슈 트랜지션 목록 조회
   */
  async listTransitions(issueId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/transitions`,
      query: { expand: 'transitions.fields' },
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 이슈 트랜지션 실행
   */
  async transitionIssue(issueId: string, issueTransition: any): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/transitions`,
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(issueTransition),
    })
  }

  /**
   * 사용자 검색
   */
  async searchUsers(options: {
    username?: string
    query?: string
    startAt?: number
    maxResults?: number
    includeActive?: boolean
    includeInactive?: boolean
  }): Promise<any[]> {
    const uri = this.makeUri({
      pathname: '/user/search',
      query: options,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 사용자 조회
   */
  async getUser(accountId: string, expand?: string): Promise<any> {
    const uri = this.makeUri({
      pathname: '/user',
      query: { accountId, expand },
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 모든 사용자 조회
   */
  async getUsers(startAt: number = 0, maxResults: number = 100): Promise<any[]> {
    const uri = this.makeUri({
      pathname: '/users/search',
      query: { startAt, maxResults },
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 버전 목록 조회
   */
  async getVersions(project: string, query: Record<string, any> = {}): Promise<any[]> {
    const uri = this.makeUri({
      pathname: `/project/${project}/versions`,
      query,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 버전 조회
   */
  async getVersion(version: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/version/${version}`,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 버전 생성
   */
  async createVersion(version: any): Promise<any> {
    const uri = this.makeUri({
      pathname: '/version',
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(version),
    })
  }

  /**
   * 버전 업데이트
   */
  async updateVersion(version: any): Promise<any> {
    const uri = this.makeUri({
      pathname: `/version/${version.id}`,
    })

    return await this.doRequest(uri, {
      method: 'PUT',
      body: JSON.stringify(version),
    })
  }

  /**
   * 버전 삭제
   */
  async deleteVersion(versionId: string, moveFixIssuesToId?: string, moveAffectedIssuesToId?: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/version/${versionId}`,
      query: {
        moveFixIssuesTo: moveFixIssuesToId,
        moveAffectedIssuesTo: moveAffectedIssuesToId,
      },
    })

    return await this.doRequest(uri, { method: 'DELETE' })
  }

  /**
   * 필드 목록 조회
   */
  async listFields(): Promise<any[]> {
    const uri = this.makeUri({
      pathname: '/field',
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 우선순위 목록 조회
   */
  async listPriorities(): Promise<any[]> {
    const uri = this.makeUri({
      pathname: '/priority',
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 컴포넌트 목록 조회
   */
  async listComponents(project: string): Promise<any[]> {
    const uri = this.makeUri({
      pathname: `/project/${project}/components`,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 컴포넌트 생성
   */
  async addNewComponent(component: any): Promise<any> {
    const uri = this.makeUri({
      pathname: '/component',
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(component),
    })
  }

  /**
   * 컴포넌트 업데이트
   */
  async updateComponent(componentId: string, component: any): Promise<any> {
    const uri = this.makeUri({
      pathname: `/component/${componentId}`,
    })

    return await this.doRequest(uri, {
      method: 'PUT',
      body: JSON.stringify(component),
    })
  }

  /**
   * 컴포넌트 삭제
   */
  async deleteComponent(id: string, moveIssuesTo?: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/component/${id}`,
      query: { moveIssuesTo },
    })

    return await this.doRequest(uri, { method: 'DELETE' })
  }

  /**
   * 워크로그 추가
   */
  async addWorklog(
    issueId: string,
    worklog: any,
    newEstimate: string | null = null,
    options: Record<string, any> = {}
  ): Promise<any> {
    const query: Record<string, any> = { ...options }
    if (newEstimate) {
      query.newEstimate = newEstimate
    }

    const uri = this.makeUri({
      pathname: `/issue/${issueId}/worklog`,
      query,
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(worklog),
    })
  }

  /**
   * 워크로그 삭제
   */
  async deleteWorklog(issueId: string, worklogId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/worklog/${worklogId}`,
    })

    return await this.doRequest(uri, { method: 'DELETE' })
  }

  /**
   * 워크로그 업데이트
   */
  async updateWorklog(issueId: string, worklogId: string, body: any): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueId}/worklog/${worklogId}`,
    })

    return await this.doRequest(uri, {
      method: 'PUT',
      body: JSON.stringify(body),
    })
  }

  /**
   * 이슈 와처 조회
   */
  async getIssueWatchers(issueNumber: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueNumber}/watchers`,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 와처 추가
   */
  async addWatcher(issueKey: string, username: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueKey}/watchers`,
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(username),
    })
  }

  /**
   * 담당자 변경
   */
  async updateAssignee(issueKey: string, assigneeName: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueKey}/assignee`,
    })

    return await this.doRequest(uri, {
      method: 'PUT',
      body: JSON.stringify({ name: assigneeName }),
    })
  }

  /**
   * 담당자 변경 (Account ID 사용)
   */
  async updateAssigneeWithId(issueKey: string, userId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueKey}/assignee`,
    })

    return await this.doRequest(uri, {
      method: 'PUT',
      body: JSON.stringify({ accountId: userId }),
    })
  }

  /**
   * 이슈 링크 생성
   */
  async issueLink(link: any): Promise<any> {
    const uri = this.makeUri({
      pathname: '/issueLink',
    })

    return await this.doRequest(uri, {
      method: 'POST',
      body: JSON.stringify(link),
    })
  }

  /**
   * 이슈 링크 타입 목록 조회
   */
  async listIssueLinkTypes(): Promise<any> {
    const uri = this.makeUri({
      pathname: '/issueLinkType',
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 이슈 링크 삭제
   */
  async deleteIssueLink(linkId: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issueLink/${linkId}`,
    })

    return await this.doRequest(uri, { method: 'DELETE' })
  }

  /**
   * 이슈 변경 이력 조회
   */
  async getIssueChangelog(issueNumber: string, startAt: number = 0, maxResults: number = 50): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueNumber}/changelog`,
      query: { startAt, maxResults },
    })

    return await this.doRequest(uri, { method: 'GET' })
  }

  /**
   * 이슈 속성 조회
   */
  async getIssueProperty(issueNumber: string, property: string): Promise<any> {
    const uri = this.makeUri({
      pathname: `/issue/${issueNumber}/properties/${property}`,
    })

    return await this.doRequest(uri, { method: 'GET' })
  }
}
