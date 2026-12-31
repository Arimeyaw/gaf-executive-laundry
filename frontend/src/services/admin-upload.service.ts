import api from '../api/axios'

export const adminUploadService = {
  async image(file: File): Promise<{ url: string; filename: string; size: number }> {
    const body = new FormData()
    body.append('file', file)
    return (await api.post('/admin/uploads/images', body, { timeout: 60_000 })).data
  },
}
