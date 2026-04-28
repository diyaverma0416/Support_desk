import { FaBoxes, FaChartBar, FaPlus, FaSignOutAlt, FaTicketAlt } from 'react-icons/fa'
import { NavLink, useNavigate } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { logout } from '../features/auth/authSlice'

function AppShell({ title, subtitle, actions, children }) {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)

  const navItems = [
    { to: '/dashboard', label: 'Dashboard', icon: <FaChartBar /> },
    { to: '/tickets', label: 'Tickets', icon: <FaTicketAlt /> },
    ...(user.role !== 'employee'
      ? [{ to: '/assets', label: 'Assets', icon: <FaBoxes /> }]
      : []),
    ...(user.role === 'employee'
      ? [{ to: '/new-ticket', label: 'Create Ticket', icon: <FaPlus /> }]
      : []),
  ]

  const onLogout = () => {
    dispatch(logout())
    navigate('/login')
  }

  return (
    <div className='app-shell'>
      <aside className='sidebar'>
        <div className='sidebar-brand'>
          <span className='eyebrow'>NexusDesk</span>
          <h2>ITSM Console</h2>
          <p>{user.role.replace('_', ' ')} workspace</p>
        </div>
        <nav className='sidebar-nav'>
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? 'sidebar-link active' : 'sidebar-link'
              }
            >
              {item.icon}
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className='sidebar-footer'>
          <div className='user-chip'>
            <strong>{user.name}</strong>
            <span>{user.employeeId}</span>
          </div>
          <button className='btn btn-reverse btn-block' onClick={onLogout}>
            <FaSignOutAlt /> Logout
          </button>
        </div>
      </aside>

      <main className='shell-content'>
        <header className='shell-header'>
          <div>
            <span className='eyebrow'>{user.role.replace('_', ' ')}</span>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          {actions ? <div className='shell-actions'>{actions}</div> : null}
        </header>
        {children}
      </main>
    </div>
  )
}

export default AppShell
