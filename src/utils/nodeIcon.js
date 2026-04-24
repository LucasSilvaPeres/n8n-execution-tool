import {
  Webhook, Globe, Code2, GitBranch, Shuffle, Layers, Clock, Mail,
  Database, Table2, Play, ArrowRightLeft, Filter, Zap, MessageSquare,
  Send, FileJson, Timer, Repeat, SplitSquareHorizontal, RotateCcw,
  Braces, Terminal, Box, Cpu, Hash, CircleDot, Workflow,
} from 'lucide-react'

// [icon, bgColor]
const TYPE_MAP = {
  // Triggers
  'n8n-nodes-base.manualTrigger':       [Play,                 'bg-orange-500'],
  'n8n-nodes-base.scheduleTrigger':     [Clock,                'bg-orange-500'],
  'n8n-nodes-base.webhook':             [Webhook,              'bg-orange-500'],
  'n8n-nodes-base.respondToWebhook':    [Webhook,              'bg-orange-400'],
  'n8n-nodes-base.wait':                [Timer,                'bg-orange-400'],
  // HTTP / API
  'n8n-nodes-base.httpRequest':         [Globe,                'bg-blue-500'],
  'n8n-nodes-base.graphql':             [Braces,               'bg-blue-500'],
  // Flow control
  'n8n-nodes-base.if':                  [GitBranch,            'bg-yellow-500'],
  'n8n-nodes-base.switch':              [Shuffle,              'bg-yellow-500'],
  'n8n-nodes-base.merge':               [ArrowRightLeft,       'bg-yellow-500'],
  'n8n-nodes-base.splitInBatches':      [Layers,               'bg-yellow-500'],
  'n8n-nodes-base.filter':              [Filter,               'bg-yellow-500'],
  'n8n-nodes-base.limit':               [Hash,                 'bg-yellow-500'],
  'n8n-nodes-base.removeDuplicates':    [Repeat,               'bg-yellow-500'],
  'n8n-nodes-base.splitOut':            [SplitSquareHorizontal,'bg-yellow-500'],
  'n8n-nodes-base.aggregate':           [Layers,               'bg-yellow-500'],
  'n8n-nodes-base.noOp':                [CircleDot,            'bg-gray-500'],
  'n8n-nodes-base.stopAndError':        [CircleDot,            'bg-red-500'],
  // Data transform
  'n8n-nodes-base.set':                 [Zap,                  'bg-green-500'],
  'n8n-nodes-base.editFields':          [Zap,                  'bg-green-500'],
  'n8n-nodes-base.code':                [Code2,                'bg-green-600'],
  'n8n-nodes-base.function':            [Code2,                'bg-green-600'],
  'n8n-nodes-base.functionItem':        [Code2,                'bg-green-600'],
  'n8n-nodes-base.executeWorkflow':     [Workflow,             'bg-green-700'],
  'n8n-nodes-base.executeWorkflowTrigger': [Workflow,          'bg-orange-500'],
  'n8n-nodes-base.transformation':      [RotateCcw,            'bg-green-500'],
  // File / JSON
  'n8n-nodes-base.readWriteFile':       [FileJson,             'bg-indigo-500'],
  'n8n-nodes-base.extractFromFile':     [FileJson,             'bg-indigo-500'],
  'n8n-nodes-base.xml':                 [FileJson,             'bg-indigo-400'],
  'n8n-nodes-base.html':                [FileJson,             'bg-indigo-400'],
  'n8n-nodes-base.markdown':            [FileJson,             'bg-indigo-400'],
  // Databases
  'n8n-nodes-base.mysql':               [Database,             'bg-cyan-600'],
  'n8n-nodes-base.postgres':            [Database,             'bg-cyan-700'],
  'n8n-nodes-base.mssql':               [Database,             'bg-cyan-600'],
  'n8n-nodes-base.mongoDb':             [Database,             'bg-green-700'],
  'n8n-nodes-base.redis':               [Database,             'bg-red-600'],
  'n8n-nodes-base.elasticsearch':       [Database,             'bg-yellow-600'],
  // Spreadsheets
  'n8n-nodes-base.googleSheets':        [Table2,               'bg-green-600'],
  'n8n-nodes-base.spreadsheetFile':     [Table2,               'bg-green-500'],
  'n8n-nodes-base.airtable':            [Table2,               'bg-yellow-500'],
  // Messaging
  'n8n-nodes-base.emailSend':           [Mail,                 'bg-sky-500'],
  'n8n-nodes-base.emailReadImap':       [Mail,                 'bg-sky-500'],
  'n8n-nodes-base.gmail':               [Mail,                 'bg-red-500'],
  'n8n-nodes-base.microsoftOutlook':    [Mail,                 'bg-blue-600'],
  'n8n-nodes-base.slack':               [MessageSquare,        'bg-purple-600'],
  'n8n-nodes-base.telegram':            [Send,                 'bg-sky-500'],
  'n8n-nodes-base.discord':             [MessageSquare,        'bg-indigo-600'],
  'n8n-nodes-base.microsoftTeams':      [MessageSquare,        'bg-blue-700'],
  'n8n-nodes-base.whatsApp':            [MessageSquare,        'bg-green-500'],
  // AI
  'n8n-nodes-langchain.openAi':         [Cpu,                  'bg-teal-600'],
  '@n8n/n8n-nodes-langchain.openAi':    [Cpu,                  'bg-teal-600'],
  'n8n-nodes-langchain.lmChatOpenAi':   [Cpu,                  'bg-teal-600'],
  '@n8n/n8n-nodes-langchain.lmChatOpenAi': [Cpu,               'bg-teal-600'],
  // Dev / misc
  'n8n-nodes-base.ssh':                 [Terminal,             'bg-gray-700'],
  'n8n-nodes-base.executeCommand':      [Terminal,             'bg-gray-700'],
}

const FALLBACK_BG = 'bg-gray-500'

export function getNodeIcon(nodeType) {
  if (!nodeType) return { Icon: Box, bg: FALLBACK_BG }
  const entry = TYPE_MAP[nodeType]
  if (entry) return { Icon: entry[0], bg: entry[1] }

  // Heuristic fallback based on type name segment
  const name = nodeType.split('.').pop()?.toLowerCase() || ''
  if (name.includes('trigger') || name.includes('webhook')) return { Icon: Zap, bg: 'bg-orange-500' }
  if (name.includes('database') || name.includes('sql') || name.includes('db')) return { Icon: Database, bg: 'bg-cyan-600' }
  if (name.includes('email') || name.includes('mail')) return { Icon: Mail, bg: 'bg-sky-500' }
  if (name.includes('http') || name.includes('api') || name.includes('request')) return { Icon: Globe, bg: 'bg-blue-500' }
  if (name.includes('code') || name.includes('script') || name.includes('function')) return { Icon: Code2, bg: 'bg-green-600' }
  if (name.includes('if') || name.includes('switch') || name.includes('branch')) return { Icon: GitBranch, bg: 'bg-yellow-500' }
  if (name.includes('schedule') || name.includes('cron') || name.includes('timer')) return { Icon: Clock, bg: 'bg-orange-500' }
  if (name.includes('message') || name.includes('chat') || name.includes('slack')) return { Icon: MessageSquare, bg: 'bg-purple-600' }

  return { Icon: Box, bg: FALLBACK_BG }
}
