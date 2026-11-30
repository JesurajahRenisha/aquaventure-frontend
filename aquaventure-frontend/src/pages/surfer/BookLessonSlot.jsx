import { Navigate, useParams } from 'react-router-dom'

/** Legacy route: booking now happens from the school profile's "Request Booking" flow. */
function BookLessonSlot() {
  const { schoolId } = useParams()
  return <Navigate to={`/surfer/schools/${schoolId}`} replace />
}

export default BookLessonSlot
