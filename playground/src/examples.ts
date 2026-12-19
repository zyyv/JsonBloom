import { builtins } from '@jsonbloom/core'
import { icons } from '@jsonbloom/plugin-icon'
import { repo } from './home/repo'
import { plugins } from './plugins'
import sample from './sample.json'

export const examples = [
  {
    id: 'color',
    name: 'Color',
    icon: icons.palette,
    description: 'Select a swatch to inspect a color, or open Palette to compare shades across color spaces.',
    data: { accent: '#a19ec2', palette: sample.colorSpaces },
  },
  {
    id: 'url',
    name: 'URL',
    icon: icons.link,
    description: 'Follow a link, start an email or dial a number directly from a JSON string.',
    data: { website: repo, email: 'hello@example.com', phone: '+12025550123' },
  },
  {
    id: 'timestamp',
    name: 'Timestamp',
    icon: icons.timestamp,
    description: 'Compare Unix timestamps and ISO dates in UTC alongside their original values.',
    data: { createdAt: 1735689600000, updatedAt: '2025-01-03T09:00:00+08:00' },
  },
  {
    id: 'tags',
    name: 'Tags',
    icon: icons.tags,
    description: 'Read short lists as inline badges. Fold a list to hide its labels.',
    data: {
      tags: sample.workspace.tags,
      teams: ['Design', 'Engineering', 'Research'],
    },
  },
  {
    id: 'chart',
    name: 'Chart',
    icon: icons.chart,
    description: 'Open Chart and move along the line to inspect each day’s visitor count.',
    data: {
      visits: sample.dailyVisitors.slice(0, 10),
    },
  },
  {
    id: 'table',
    name: 'Table',
    icon: icons.table,
    description: 'Open Table to compare records. Hover over a header to see its type. A question mark marks an optional field.',
    data: {
      members: [
        { name: 'Olivia', status: 'Active', seats: 4 },
        {
          name: 'Arun',
          status: 'Active',
          seats: 2,
          team: 'Platform',
        },
        {
          name: 'Mia',
          status: 'Pending',
          seats: 1,
          team: 'Design',
        },
      ],
    },
  },
  {
    id: 'json-string',
    name: 'JSON string',
    icon: icons.braces,
    description: 'Open JSON to explore a serialized object without manually removing escape characters.',
    data: { payload: sample.previews.payload },
  },
  {
    id: 'base64',
    name: 'Base64',
    icon: icons.file,
    description: 'Open Base64 to read the decoded text, then copy it directly from the preview.',
    data: { base64: sample.previews.base64 },
  },
  {
    id: 'markdown',
    name: 'Markdown',
    icon: icons.format,
    description: 'Open Markdown to read headings, lists and inline code as formatted text.',
    data: { markdown: sample.previews.markdown },
  },
  {
    id: 'code',
    name: 'Code',
    icon: icons.origin,
    description: 'Open the code preview and choose Format to tidy the function. Origin restores the source.',
    data: { code: sample.code },
  },
  {
    id: 'icon',
    name: 'Icon',
    icon: icons.sparkle,
    description: 'Preview Iconify names with colon or dash separators. Unrecognized names stay visible as text.',
    data: sample.iconify,
  },
  {
    id: 'status',
    name: 'Status',
    icon: icons.status,
    description: 'A custom plugin turns status fields into badges. Try editing the values in the playground.',
    data: {
      build: { status: 'Active' },
      review: { status: 'Pending' },
      deploy: { status: 'Queued' },
    },
  },
]

export const pluginGroups = [
  { title: 'Built-in plugins', entries: builtins },
  { title: 'Playground extensions', entries: plugins },
].map(({ title, entries }) => ({
  title,
  items: entries.map(({ id }) => {
    const example = examples.find(item => item.id === id)
    if (!example)
      throw new Error(`Missing playground example for ${id}`)
    return example
  }),
}))
