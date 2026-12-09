import { useParams } from 'react-router-dom'
import { PostDetailPage } from '@/pages/community/PostDetailPage'

export function PostDetailRoute({ mobile = false }: { mobile?: boolean }) {
  const { id } = useParams()
  return <PostDetailPage postId={Number(id)} mobile={mobile} />
}
