import SharePaths from '@/components/SharePaths'

export default {
  title: 'Components/SharePaths',
  component: SharePaths,
  tags: ['autodocs'],
  args: {
    share: {
      smbPath: '\\\\raspnas\\multimedia',
      nfsPath: 'raspnas:/srv/shares/multimedia',
    },
  },
  parameters: {
    docs: {
      description: {
        component: 'Component used to display SMB and NFS share paths for a given share.',
      },
    },
  },
  argTypes: {
    share: { control: 'object', description: 'SMB and NFS share paths for the given share.' },
  },
}

export const SmbAndNfs = {}

export const SmbOnly = {
  args: { share: { smbPath: '\\\\raspnas\\backup' } },
}

export const BrowserOnly = {
  args: { share: {} },
}
