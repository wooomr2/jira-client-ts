export const config = {
  port: process.env.PORT || 3000,
  jira: {
    host: process.env.JIRA_HOST || '',
    username: process.env.JIRA_USERNAME || '',
    apiToken: process.env.JIRA_API_TOKEN || '',
    protocol: 'https',
    apiVersion: '3',
    strictSSL: true,
  },
}
