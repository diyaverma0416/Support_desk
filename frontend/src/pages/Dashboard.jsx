import { useEffect, useState } from 'react'
import axios from 'axios'
import { useDispatch, useSelector } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import {
  FaArrowUp,
  FaCheckCircle,
  FaClock,
  FaPlus,
  FaTicketAlt,
  FaTools,
} from 'react-icons/fa'
import Spinner from '../components/Spinner'
import AppShell from '../components/AppShell'
import { logout } from '../features/auth/authSlice'
import { toast } from 'react-toastify'

const quotes = [
  'Small fixes prevent big outages.',
  'Fast support builds quiet confidence.',
  'Reliable systems start with visible queues.',
  'Good operations make everyone else faster.',
]

const StatCard = ({ icon, value, label, tone }) => (
  <div className={`metric-card ${tone || ''}`}>
    {icon}
    <strong>{value}</strong>
    <span>{label}</span>
  </div>
)

const SimpleBarChart = ({ title, items, dataKey = 'count', labelKey = '_id' }) => (
  <section className='work-panel chart-panel'>
    <div className='panel-heading'>
      <h2>{title}</h2>
    </div>
    <div className='chart-stack'>
      {items.length ? (
        items.map((item) => {
          const max = Math.max(...items.map((entry) => entry[dataKey]), 1)
          const width = `${(item[dataKey] / max) * 100}%`
          return (
            <div key={`${title}-${item[labelKey]}`} className='chart-row'>
              <span>{item[labelKey]}</span>
              <div className='chart-bar-track'>
                <div className='chart-bar-fill' style={{ width }} />
              </div>
              <strong>{item[dataKey]}</strong>
            </div>
          )
        })
      ) : (
        <p className='empty-state'>No chart data yet.</p>
      )}
    </div>
  </section>
)

function Dashboard() {
  const [stats, setStats] = useState(null)
  const [tickets, setTickets] = useState([])
  const [staffList, setStaffList] = useState([])
  const { user } = useSelector((state) => state.auth)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  useEffect(() => {
    const loadDashboard = async () => {
      try {
        const config = {
          headers: { Authorization: `Bearer ${user.token}` },
        }

        const requests = [
          axios.get('/api/analytics/dashboard', config),
          axios.get('/api/tickets', { ...config, params: { limit: 5 } }),
        ]

        if (user.role === 'admin') {
          requests.push(axios.get('/api/users', config))
        }

        const [statsResponse, ticketsResponse, usersResponse] = await Promise.all(requests)
        setStats(statsResponse.data)
        setTickets(ticketsResponse.data.tickets)
        setStaffList(usersResponse?.data?.filter((entry) => entry.role === 'it_staff') || [])
      } catch (error) {
        const status = error?.response?.status
        if (status === 401) {
          dispatch(logout())
          toast.error('Session expired. Please login again.')
          navigate('/login')
          return
        }
        toast.error(error?.response?.data?.message || error.message)
      }
    }

    loadDashboard()
  }, [user, dispatch, navigate])

  if (!stats) {
    return <Spinner />
  }

  const quoteOfTheDay =
    quotes[new Date().getDate() % quotes.length]

  const recentActions = (
    <>
      {user.role === 'employee' ? (
        <Link to='/new-ticket' className='btn'>
          <FaPlus /> Create Ticket
        </Link>
      ) : null}
      <Link to='/tickets' className='btn btn-reverse'>
        <FaTicketAlt /> Open Queue
      </Link>
    </>
  )

  return (
    <AppShell
      title={
        user.role === 'employee'
          ? `Hi, ${user.name}`
          : user.role === 'it_staff'
            ? 'Assigned support queue'
            : 'Admin command center'
      }
      subtitle={
        user.role === 'employee'
          ? 'Track requests, submit new issues, and rate resolved support.'
          : user.role === 'it_staff'
            ? 'Manage assigned incidents, escalations, and asset-linked support work.'
            : 'Monitor tickets, workload distribution, escalations, and weekly delivery.'
      }
      actions={recentActions}
    >
      {user.role === 'employee' && (
        <section className='quote-banner'>
          <span className='eyebrow'>Quote of the day</span>
          <p>{quoteOfTheDay}</p>
        </section>
      )}

      <section className='dashboard-grid'>
        <StatCard
          icon={<FaTicketAlt />}
          value={stats.totalTickets}
          label={user.role === 'employee' ? 'Total Tickets Created' : 'Total Tickets'}
        />
        <StatCard
          icon={<FaCheckCircle />}
          value={Math.round((stats.completionRate * stats.totalTickets) / 100) || 0}
          label={user.role === 'employee' ? 'Tickets Resolved' : 'Resolved Tickets'}
          tone='success'
        />
        <StatCard
          icon={<FaClock />}
          value={stats.pendingTickets}
          label={user.role === 'employee' ? 'Tickets Ongoing' : 'Pending Tickets'}
        />
        <StatCard
          icon={<FaArrowUp />}
          value={stats.escalatedTickets}
          label='Escalated Tickets'
          tone='danger'
        />
      </section>

      {user.role === 'employee' && (
        <section className='dashboard-columns'>
          <section className='work-panel'>
            <div className='panel-heading'>
              <h2>My latest tickets</h2>
              <p>Your recent requests and current status.</p>
            </div>
            {tickets.map((ticket) => (
              <Link key={ticket._id} to={`/ticket/${ticket._id}`} className='queue-row'>
                <span>
                  <strong>{ticket.title}</strong>
                  <small>{ticket.category} / {ticket.priority}</small>
                </span>
                <em className={`status status-${ticket.status}`}>{ticket.status}</em>
              </Link>
            ))}
          </section>
          <SimpleBarChart
            title='My ratings'
            items={(stats.ratings || []).map((entry) => ({
              _id: `${entry._id} stars`,
              count: entry.count,
            }))}
          />
        </section>
      )}

      {user.role === 'it_staff' && (
        <section className='dashboard-columns'>
          <section className='work-panel'>
            <div className='panel-heading'>
              <h2>Assigned and escalated</h2>
              <p>Tickets visible to your support queue.</p>
            </div>
            {tickets.map((ticket) => (
              <Link key={ticket._id} to={`/ticket/${ticket._id}`} className='queue-row'>
                <span>
                  <strong>{ticket.title}</strong>
                  <small>
                    {ticket.asset?.assetId || ticket.assetId || 'No asset'} / {ticket.priority}
                  </small>
                </span>
                <em className={`status status-${ticket.status}`}>{ticket.status}</em>
              </Link>
            ))}
          </section>
          <section className='work-panel'>
            <div className='panel-heading'>
              <h2>Support focus</h2>
            </div>
            <div className='action-stack info-stack'>
              <div className='info-chip'>
                <FaTools />
                <span>Use the Tickets table to start, resolve, or escalate incidents.</span>
              </div>
              <div className='info-chip'>
                <FaClock />
                <span>Asset history and failure counts are available in the Assets workspace.</span>
              </div>
              <div className='info-chip'>
                <FaArrowUp />
                <span>Your workload count is reflected in smart auto-assignment for new tickets.</span>
              </div>
            </div>
          </section>
        </section>
      )}

      {user.role === 'admin' && (
        <>
          <section className='dashboard-columns'>
            <SimpleBarChart
              title='Weekly ticket overview'
              items={(stats.weeklyOverview || []).map((entry) => ({
                _id: entry._id.slice(5),
                count: entry.count,
              }))}
            />
            <SimpleBarChart
              title='Tickets per staff'
              items={stats.ticketsPerStaff || []}
              labelKey='name'
            />
          </section>
          <section className='dashboard-columns'>
            <section className='work-panel'>
              <div className='panel-heading'>
                <h2>Escalation and workforce</h2>
                <p>Reassign work to the least busy staff member from the ticket queue.</p>
              </div>
              {staffList.map((staff) => (
                <div key={staff._id} className='staff-row'>
                  <span>{staff.name}</span>
                  <strong>{staff.employeeId}</strong>
                </div>
              ))}
            </section>
            <SimpleBarChart
              title='Replacement watchlist'
              items={(stats.assetRisks || []).map((asset) => ({
                _id: asset.assetId,
                count: asset.failureCount,
              }))}
            />
          </section>
        </>
      )}
    </AppShell>
  )
}

export default Dashboard
