import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { FaIdBadge, FaTools, FaUser } from 'react-icons/fa'
import { useSelector, useDispatch } from 'react-redux'
import { register } from '../features/auth/authSlice'
import Spinner from '../components/Spinner'

function Register() {
  const [formData, setFormData] = useState({
    employeeId: '',
    name: '',
    email: '',
    role: 'employee',
    password: '',
    password2: '',
  })

  const { employeeId, name, email, role, password, password2 } = formData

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

    if (password !== password2) {
      toast.error('Passwords do not match')
    } else {
      const userData = {
        employeeId,
        name,
        email,
        role,
        password,
      }

      dispatch(register(userData))
        .unwrap()
        .then((user) => {
          // NOTE: by unwrapping the AsyncThunkAction we can navigate the user after
          // getting a good response from our API or catch the AsyncThunkAction
          // rejection to show an error message
          toast.success(`Registered new user - ${user.name}`)
          navigate('/dashboard')
        })
        .catch(toast.error)
    }
  }

  if (isLoading) {
    return <Spinner />
  }

  return (
    <main className='auth-shell compact'>
      <section className='auth-copy'>
        <span className='eyebrow'>Identity enrollment</span>
        <h1>Create your helpdesk access</h1>
        <p>
          Register as an employee or IT staff member. Admin accounts are managed
          separately so service ownership stays controlled.
        </p>
        <div className='role-strip'>
          <span><FaIdBadge /> Employee ID required</span>
          <span><FaTools /> IT staff supported</span>
        </div>
      </section>

      <section className='auth-panel'>
        <div className='panel-heading'>
          <h2>Register</h2>
          <p>Use your organization identity details.</p>
        </div>
        <form onSubmit={onSubmit}>
          <div className='segmented-control'>
            {[
              ['employee', 'Employee'],
              ['it_staff', 'IT Staff'],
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
            <label htmlFor='employeeId'>Employee ID</label>
            <input
              type='text'
              className='form-control'
              id='employeeId'
              name='employeeId'
              value={employeeId}
              onChange={onChange}
              placeholder='EMP-1024'
              required
            />
          </div>
          <div className='form-group'>
            <label htmlFor='name'>Full name</label>
            <input
              type='text'
              className='form-control'
              id='name'
              name='name'
              value={name}
              onChange={onChange}
              placeholder='Enter your name'
              required
            />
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
            <label htmlFor='password2'>Confirm password</label>
            <input
              type='password'
              className='form-control'
              id='password2'
              name='password2'
              value={password2}
              onChange={onChange}
              placeholder='Confirm password'
              required
            />
          </div>
          <div className='form-group'>
            <button className='btn btn-block'>
              <FaUser /> Create account
            </button>
          </div>
        </form>
      </section>
    </main>
  )
}

export default Register
