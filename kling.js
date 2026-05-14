import { generateKlingToken } from './auth'

const KLING_BASE = 'https://api.klingai.com'

// Image to Video generate karo
export async function createImageToVideo({ imageUrl, imageBase64, prompt, duration, mode }) {
  const token = await generateKlingToken()

  const body = {
    model_name: 'kling-v2-master',
    prompt: prompt || '',
    duration: duration || '5',
    mode: mode || 'std',
  }

  if (imageBase64) {
    body.image = imageBase64
  } else if (imageUrl) {
    body.image_url = imageUrl
  }

  const res = await fetch(`${KLING_BASE}/v1/videos/image2video`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || 'Kling API error')
  }

  return res.json()
}

// Text to Video generate karo
export async function createTextToVideo({ prompt, duration, mode, aspectRatio }) {
  const token = await generateKlingToken()

  const res = await fetch(`${KLING_BASE}/v1/videos/text2video`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model_name: 'kling-v2-master',
      prompt,
      duration: duration || '5',
      mode: mode || 'std',
      aspect_ratio: aspectRatio || '9:16',
    }),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || 'Kling API error')
  }

  return res.json()
}

// Motion Control - video se motion copy karo
export async function createMotionControl({ imageBase64, imageUrl, videoBase64, videoUrl, prompt, duration }) {
  const token = await generateKlingToken()

  const body = {
    model_name: 'kling-v2-master',
    duration: duration || '5',
    mode: 'std',
    prompt: prompt || '',
  }

  if (imageBase64) body.image = imageBase64
  else if (imageUrl) body.image_url = imageUrl

  if (videoBase64) body.video = videoBase64
  else if (videoUrl) body.video_url = videoUrl

  const res = await fetch(`${KLING_BASE}/v1/videos/motion-ctrl/image2video`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || 'Motion Control API error')
  }

  return res.json()
}

// Task status check karo
export async function getTaskStatus(taskId, type = 'image2video') {
  const token = await generateKlingToken()

  const endpoint = type === 'text2video'
    ? `${KLING_BASE}/v1/videos/text2video/${taskId}`
    : type === 'motion'
    ? `${KLING_BASE}/v1/videos/motion-ctrl/image2video/${taskId}`
    : `${KLING_BASE}/v1/videos/image2video/${taskId}`

  const res = await fetch(endpoint, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.message || 'Status check error')
  }

  return res.json()
}
