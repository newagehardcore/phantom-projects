import { defineType, defineField } from 'sanity'
import PhotoGalleryInput from '../components/PhotoGalleryInput'
import { AudioDropInput, VideoDropInput } from '../components/MediaDropInput'
import MonthYearInput from '../components/MonthYearInput'
import { MAX_THUMBNAIL_ZOOM } from '../../lib/thumbnailImage'

const archivedOriginalVideo = defineField({
  name: 'originalFile',
  title: 'Archived original',
  type: 'file',
  readOnly: true,
  description: 'Original upload retained after switching playback.',
  hidden: ({ value }) => !value,
})

const videoDisplayRole = defineField({
  name: 'displayRole',
  title: 'Show in',
  type: 'string',
  initialValue: 'both',
  options: {
    list: [
      { title: 'Wall thumbnail cycling only', value: 'thumbnail' },
      { title: 'Project modal only', value: 'project' },
      { title: 'Both (thumbnail cycling + modal)', value: 'both' },
    ],
    layout: 'radio',
  },
})

export const projectSchema = defineType({
  name: 'project',
  title: 'Project',
  type: 'document',
  fields: [
    defineField({
      name: 'archived',
      title: 'Archived',
      type: 'boolean',
      description: 'Publish this setting to hide the project from the public site or restore it.',
      initialValue: false,
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'title' },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'title',
      title: 'Title',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'subtitleType',
      title: 'Subtitle Prefix',
      type: 'string',
      options: {
        list: [
          { title: 'By', value: 'By' },
          { title: 'With', value: 'With' },
          { title: 'For', value: 'For' },
          { title: 'None (in quotes)', value: 'None' },
        ],
      },
    }),
    defineField({
      name: 'subtitleName',
      title: 'Subtitle Name',
      type: 'string',
      description: 'When Subtitle Prefix is None, quotation marks are added automatically on the site. Enter the text without surrounding quotes.',
    }),
    defineField({
      name: 'subtitleUrl',
      title: 'Subtitle URL (optional)',
      type: 'url',
    }),
    defineField({
      name: 'collaborators',
      title: 'Collaborators',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'name', title: 'Name', type: 'string', validation: (Rule) => Rule.required() }),
            defineField({ name: 'url', title: 'URL (optional)', type: 'url' }),
          ],
          preview: { select: { title: 'name', subtitle: 'url' } },
        },
      ],
    }),
    defineField({
      name: 'date',
      title: 'Date',
      type: 'string',
      description: 'Month and year only.',
      components: { input: MonthYearInput },
      validation: (Rule) => Rule.custom((value) =>
        !value || /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
          ? true
          : 'Choose a month and year.'
      ),
    }),
    defineField({
      name: 'type',
      title: 'Type',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Film', value: 'Film' },
          { title: 'Art', value: 'Art' },
          { title: 'Fashion', value: 'Fashion' },
          { title: 'Performance', value: 'Performance' },
          { title: 'Releases', value: 'Releases' },
          { title: 'Collaborations', value: 'Collaborations' },
          { title: 'Campaign', value: 'Campaign' },
        ],
        layout: 'grid',
      },
    }),
    defineField({
      name: 'roles',
      title: 'Role',
      type: 'array',
      of: [{ type: 'string' }],
      options: {
        list: [
          { title: 'Composition', value: 'Composition' },
          { title: 'Production', value: 'Production' },
          { title: 'Sound Design', value: 'Sound Design' },
          { title: 'Mixing', value: 'Mixing' },
          { title: 'Mastering', value: 'Mastering' },
          { title: 'Recording', value: 'Recording' },
          { title: 'Music Supervision', value: 'Music Supervision' },
          { title: 'Music Direction', value: 'Music Direction' },
          { title: 'Music Editing', value: 'Music Editing' },
          { title: 'Music Programming', value: 'Music Programming' },
          { title: 'Vocal Production', value: 'Vocal Production' },
          { title: 'Conducting', value: 'Conducting' },
          { title: 'Performance', value: 'Performance' },
          { title: 'Arrangement', value: 'Arrangement' },
          { title: 'Orchestration', value: 'Orchestration' },
          { title: 'Songwriting', value: 'Songwriting' },
          { title: 'Film Scoring', value: 'Film Scoring' },
          { title: 'Lyrics', value: 'Lyrics' },
          { title: 'Sound Installation', value: 'Sound Installation' },
          { title: 'Creative Direction', value: 'Creative Direction' },
          { title: 'Audiovisual Direction', value: 'Audiovisual Direction' },
          { title: 'Technical Director', value: 'Technical Director' },
          { title: 'Spatial Audio', value: 'Spatial Audio' },
          { title: 'Keyboardist', value: 'Keyboardist' },
        ],
        layout: 'grid',
      },
    }),
    defineField({
      name: 'description',
      title: 'Description',
      type: 'text',
    }),
    defineField({
      name: 'press',
      title: 'Press',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'name', title: 'Publication / Article Title', type: 'string', validation: (Rule) => Rule.required() }),
            defineField({ name: 'url', title: 'URL', type: 'url' }),
          ],
          preview: { select: { title: 'name', subtitle: 'url' } },
        },
      ],
    }),
    defineField({
      name: 'presentedAt',
      title: 'Presented At',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'name', title: 'Venue / Festival', type: 'string', validation: (Rule) => Rule.required() }),
            defineField({ name: 'url', title: 'URL (optional)', type: 'url' }),
          ],
          preview: { select: { title: 'name', subtitle: 'url' } },
        },
      ],
    }),
    defineField({
      name: 'watchOn',
      title: 'Watch On',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'name', title: 'Platform / Link Label', type: 'string', validation: (Rule) => Rule.required() }),
            defineField({ name: 'url', title: 'URL', type: 'url' }),
          ],
          preview: { select: { title: 'name', subtitle: 'url' } },
        },
      ],
    }),
    defineField({
      name: 'photos',
      title: 'Photos',
      description: 'Drag and drop multiple images here to upload them as a batch.',
      type: 'array',
      components: { input: PhotoGalleryInput },
      of: [
        {
          type: 'image',
          options: { hotspot: true },
          initialValue: { hotspot: { x: 0.5, y: 0.25, width: 1, height: 1 }, displayRole: 'both' },
          fields: [
            defineField({ name: 'alt', title: 'Alt text', type: 'string' }),
            defineField({
              name: 'thumbnailZoom',
              title: 'Thumbnail zoom',
              type: 'number',
              description: 'Magnification for the wall thumbnail, centered on the saved focal point.',
              validation: (Rule) => Rule.min(1).max(MAX_THUMBNAIL_ZOOM),
            }),
            defineField({
              name: 'displayRole',
              title: 'Show in',
              type: 'string',
              initialValue: 'both',
              options: {
                list: [
                  { title: 'Wall thumbnail cycling only', value: 'thumbnail' },
                  { title: 'Project modal only', value: 'project' },
                  { title: 'Both (thumbnail cycling + modal)', value: 'both' },
                ],
                layout: 'radio',
              },
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'videos',
      title: 'Videos',
      type: 'array',
      components: { input: VideoDropInput },
      of: [
        {
          type: 'object',
          name: 'uploadedVideo',
          title: 'Uploaded Video',
          fields: [
            defineField({ name: 'file', title: 'Video file', type: 'file' }),
            archivedOriginalVideo,
            defineField({
              name: 'webFile',
              title: 'Web playback copy',
              type: 'file',
              description: 'Upload a smaller web encode here. The site uses it for playback and keeps the original stored separately.',
              options: { accept: 'video/mp4,video/webm,.mp4,.webm' },
            }),
            defineField({ name: 'caption', type: 'string' }),
            defineField({ name: 'poster', title: 'Video preview image', type: 'image', options: { hotspot: true }, description: 'Optional still shown before playback and used for wall thumbnails.' }),
            videoDisplayRole,
          ],
        },
        {
          type: 'object',
          name: 'linkedVideo',
          title: 'Linked Video (YouTube / Vimeo)',
          fields: [
            defineField({ name: 'url', type: 'url', description: 'YouTube or Vimeo URL' }),
            defineField({ name: 'caption', type: 'string' }),
            defineField({ name: 'poster', title: 'Video preview image', type: 'image', options: { hotspot: true }, description: 'Optional still shown before playback. Overrides the automatic preview.' }),
            videoDisplayRole,
            defineField({
              name: 'wallPlayback',
              title: 'Play video on the wall',
              type: 'boolean',
              description: 'Turn off to use the poster as a still frame in the thumbnail cycle.',
            }),
            archivedOriginalVideo,
            defineField({
              name: 'webFile',
              title: 'Archived web encode',
              type: 'file',
              readOnly: true,
              hidden: ({ value }) => !value,
            }),
          ],
        },
      ],
    }),
    defineField({
      name: 'audio',
      title: 'Audio',
      type: 'array',
      components: { input: AudioDropInput },
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'file', type: 'file' }),
            defineField({ name: 'caption', type: 'string' }),
          ],
        },
      ],
    }),
    defineField({
      name: 'links',
      title: 'External Links',
      type: 'array',
      of: [
        {
          type: 'object',
          fields: [
            defineField({ name: 'label', type: 'string' }),
            defineField({ name: 'url', type: 'url' }),
          ],
        },
      ],
    }),
    defineField({
      name: 'order',
      title: 'Display Order',
      type: 'number',
      description: 'Lower number = more prominent position on the wall.',
    }),
  ],
})

