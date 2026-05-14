import { createMotionControl } from '../../../lib/kling'

export const config = { api: { bodyParser: { sizeLimit: '20mb' } } }

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' })

  try {
    const { imageBase64, imageUrl, videoBase64, videoUrl, prompt, duration } = req.body

    if (!imageBase64 && !imageUrl) {
      return res.status(400).json({ error: 'Reference image required hai' })
    }
    if (!videoBase64 && !videoUrl) {
      return res.status(400).json({ error: 'Reference video required hai' })
    }

    const result = await createMotionControl({ imageBase64, imageUrl, videoBase64, videoUrl, prompt, duration })
    return res.status(200).json(result)
  } catch (err) {
    console.error('motion-ctrl error:', err)
    return res.status(500).json({ error: err.message })
  }
}
