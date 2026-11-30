import { Navigate } from 'react-router-dom'

/** Legacy route: confirmations are now shown in the booking modal; send surfers to their history. */
function BookingConfirmed() {
  return <Navigate to="/surfer/bookings" replace />
}

export default BookingConfirmed
