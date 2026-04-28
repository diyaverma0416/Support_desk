import { useState } from 'react'
import { toast } from 'react-toastify'
import { Link, useNavigate } from 'react-router-dom'
import { FaShieldAlt, FaTools, FaUserTie } from 'react-icons/fa'
import { useSelector, useDispatch } from 'react-redux'
import { login, logout } from '../features/auth/authSlice'
import Spinner from '../components/Spinner'

function Login() {
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    role: 'employee',
  })

  const { email, password, role } = formData

  const dispatch = useDispatch()
  const navigate = useNavigate()

  const { isLoading } = useSelector((state) => state.auth)

  const onChange = (e) => {
    setFormData((prevState) => ({
      ...prevState,
      [e.target.name]: e.target.value,
    }))
  }

  // NOTE: no need for useEffect here as we can catch the
  // AsyncThunkAction rejection in our onSubmit or redirect them on the
  // resolution
  // Side effects shoulld go in event handlers where possible
  // source: - https://beta.reactjs.org/learn/keeping-components-pure#where-you-can-cause-side-effects

  const onSubmit = (e) => {
    e.preventDefault()

    const userData = {
      email,
      password,
    }

    dispatch(login(userData))
      .unwrap()
      .then((user) => {
        if (user.role !== role) {
          dispatch(logout())
          toast.error(
            `These credentials belong to ${user.role.replace(
              '_',
              ' '
            )}, not ${role.replace('_', ' ')}`
          )
          return
        }
        // NOTE: by unwrapping the AsyncThunkAction we can navigate the user after
        // getting a good response from our API or catch the AsyncThunkAction
        // rejection to show an error message
        toast.success(`Logged in as ${user.name}`)
        navigate('/dashboard')
      })
      .catch(toast.error)
  }

  if (isLoading) {
    return <Spinner />
  }

  return (
    <main className='auth-shell'>
      <section className='auth-copy'>
        <span className='eyebrow'>On-premise ITSM portal</span>
        <h1>NexusDesk Service Management</h1>
        <p>
          Role-aware access for employees, IT support teams, and administrators
          with SLA tracking, asset context, and ticket workload visibility.
        </p>
        <div className='role-strip'>
          <span><FaShieldAlt /> Admin control</span>
          <span><FaTools /> IT staff queue</span>
          <span><FaUserTie /> Employee portal</span>
        </div>
      </section>

      <section className='auth-panel'>
        <div className='panel-heading'>
          <h2>Sign in</h2>
          <p>Select your portal role and enter your credentials.</p>
        </div>
        <form onSubmit={onSubmit}>
          <div className='segmented-control'>
            {[
              ['admin', 'Admin'],
              ['it_staff', 'IT Staff'],
              ['employee', 'Employee'],
            ].map(([value, label]) => (
              <label
                key={value}
                className={role === value ? 'segment active' : 'segment'}
              >
                <input
                  type='radio'
                  name='role'
                  value={value}
                  checked={role === value}
                  onChange={onChange}
                />
                {label}
              </label>
            ))}
          </div>
          <div className='form-group'>
            <label htmlFor='email'>Email address</label>
            <input
              type='email'
              className='form-control'
              id='email'
              name='email'
              value={email}
              onChange={onChange}
              placeholder='Enter your email'
              required
            />
          </div>
          <div className='form-group'>
            <label htmlFor='password'>Password</label>
            <input
              type='password'
              className='form-control'
              id='password'
              name='password'
              value={password}
              onChange={onChange}
              placeholder='Enter password'
              required
            />
          </div>
          <div className='form-group'>
            <button className='btn btn-block'>Enter portal</button>
          </div>
        </form>
        <p className='auth-switch'>
          New user? <Link to='/register'>Register employee or IT staff access</Link>
        </p>
      </section>
    </main>
  )
}

export default Login
