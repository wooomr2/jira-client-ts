/**
 * Jira API 클라이언트 옵션 인터페이스
 */
export interface JiraApiOptions {
  protocol?: string
  host: string
  port?: string
  username?: string
  password?: string
  apiVersion?: string
  base?: string
  intermediatePath?: string
  strictSSL?: boolean
  timeout?: number
  webhookVersion?: string
  bearer?: string
}

/**
 * Jira 검색 옵션 인터페이스
 */
export interface SearchOptions {
  startAt?: number
  maxResults?: number
  fields?: string[] | string
  expand?: string[] | string
}

/**
 * URI 생성 옵션 인터페이스
 */
export interface UriOptions {
  pathname: string
  query?: Record<string, any>
  intermediatePath?: string
}

export interface JiraSearchResult {
  isLast: boolean
  issues: JiraIssue[]
}

export interface JiraUser {
  accountId: string
  accountType?: string
  active: boolean
  avatarUrls?: {
    '16x16'?: string
    '24x24'?: string
    '32x32'?: string
    '48x48'?: string
  }
  displayName: string
  key?: string
  name?: string
  self: string
}

export interface JiraStatus {
  self?: string
  description?: string
  iconUrl?: string
  name: string
  id?: string
  statusCategory?: {
    self: string
    id: number
    key: string
    colorName: string
    name: string
  }
}

export interface JiraPriority {
  id?: string
  name: string
  iconUrl?: string
  self?: string
}

export interface JiraCategory {
  self: string
  id: string
  name: string
  description?: string
}

export interface JiraProject {
  id: string
  key: string
  name: string
  avatarUrls?: {
    '16x16'?: string
    '24x24'?: string
    '32x32'?: string
    '48x48'?: string
  }
  projectCategory?: JiraCategory
  simplified?: boolean
  style?: string
  insight?: {
    totalIssueCount: number
    lastIssueUpdateTime: string
  }
  self: string
}

export interface JiraAttachment {
  id: number
  self: string
  filename: string
  author: JiraUser
  created: string
  size: number
  mimeType: string
  content: string
}

export interface JiraComment {
  id: string
  self: string
  author: JiraUser
  body: string
  updateAuthor: JiraUser
  created: string
  updated: string
  visibility?: {
    type: string
    value: string
    identifier?: string
  }
}

export interface JiraIssueLink {
  id: string
  type: {
    id: string
    name: string
    inward: string
    outward: string
  }
  inwardIssue?: {
    id: string
    key: string
    self: string
    fields: {
      status: JiraStatus
    }
  }
  outwardIssue?: {
    id: string
    key: string
    self: string
    fields: {
      status: JiraStatus
    }
  }
}

export interface JiraWorklog {
  id: string
  self: string
  author: JiraUser
  updateAuthor: JiraUser
  comment?: string
  created?: string
  updated: string
  visibility?: {
    type: string
    value: string
    identifier?: string
  }
  started: string
  timeSpent: string
  timeSpentSeconds: number
  issueId: string
}

export interface JiraTimeTracking {
  originalEstimate?: string
  remainingEstimate?: string
  timeSpent?: string
  originalEstimateSeconds?: number
  remainingEstimateSeconds?: number
  timeSpentSeconds?: number
}

export interface JiraWatcher {
  self: string
  isWatching: boolean
  watchCount: number
  watchers?: JiraUser[]
}

export interface JiraSubTask {
  id: string
  type: {
    id: string
    name: string
    inward: string
    outward: string
  }
  outwardIssue: {
    id: string
    key: string
    self: string
    fields: {
      status: JiraStatus
    }
  }
}

export interface JiraIssue {
  expand: string
  id: string
  self: string
  key: string
  fields: {
    summary?: string
    status?: JiraStatus
    assignee?: JiraUser | null
    priority?: JiraPriority
    created?: string
    updated?: string | number
    description?: string
    project?: JiraProject
    issuetype?: {
      id: string
      name: string
      description?: string
      iconUrl?: string
      self: string
      subtask?: boolean
    }
    reporter?: JiraUser
    creator?: JiraUser
    labels?: string[]
    components?: any[]
    fixVersions?: any[]
    affectedVersions?: any[]
    attachment?: JiraAttachment[]
    comment?: JiraComment[]
    issuelinks?: JiraIssueLink[]
    worklog?: JiraWorklog[]
    timetracking?: JiraTimeTracking
    watcher?: JiraWatcher
    resolution?: JiraResolution
    'sub-tasks'?: JiraSubTask[]
    parent?: {
      id: string
      key: string
      self: string
      fields: {
        summary: string
        status: JiraStatus
      }
    }
    [key: string]: any
  }
}

export interface JiraResolution {
  self: string
  id: string
  name: string
  description?: string
}

export interface ExcelExportOptions {
  filename?: string
  fields?: string[]
}

export interface JiraCustomField {
  self: string
  id: string
  value: string
}
