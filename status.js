import { getTaskStatus } from '../../../lib/kling'

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const { taskId, type } = req.query

    if (!taskId) return res.status(400).json({ error: 'taskId required' })

    const result = await getTaskStatus(taskId, type || 'image2video')
    return res.status(200).json(result)
  } catch (err) {
    console.error('status error:', err)
    return res.status(500).json({ error: err.message })
  }
}
