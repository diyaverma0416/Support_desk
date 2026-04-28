import { Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import Login from './Login'

function Home() {
  const { user } = useSelector((state) => state.auth)

  if (!user) {
    return <Login />
  }

  return <Navigate to='/dashboard' replace />
}

export default Home
