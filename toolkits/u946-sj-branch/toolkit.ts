import { defineToolkit } from '@student-api'

// A room name identifies repeated programmes. Switch closure tests on in Properties.
export default defineToolkit({
  name: 'u946-sj-branch',
  custom: { nodes: {
    roomName: { kind: 'text', label: 'Room name' },
    testClosure: { kind: 'boolean', label: 'Test closure', default: false,
      description: 'Close this space in its own trial. The entrance stays open.' }
  } }
})
