import { useEffect, useMemo, useState } from 'react'
import { toast } from 'react-toastify'
import { useSelector, useDispatch } from 'react-redux'
import { Link, useParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import Spinner from '../components/Spinner'
import NoteItem from '../components/NoteItem'
import { getNotes, createNote } from '../features/notes/noteSlice'
import {
  assignTicket,
  escalateTicket,
  getTicket,
  rateTicket,
  updateTicket,
} from '../features/tickets/ticketSlice'
import axios from 'axios'

function Ticket() {
  const { ticketId } = useParams()
  const dispatch = useDispatch()
  const { user } = useSelector((state) => state.auth)
  const { ticket } = useSelector((state) => state.tickets)
  const { notes } = useSelector((state) => state.notes)
  const [noteText, setNoteText] = useState('')
  const [rating, setRating] = useState(5)
  const [staffList, setStaffList] = useState([])
  const [assignmentDraft, setAssignmentDraft] = useState({
    assignedTo: '',
    status: 'in-progress',
  })

  useEffect(() => {
    dispatch(getTicket(ticketId)).unwrap().catch(toast.error)
    dispatch(getNotes(ticketId)).unwrap().catch(toast.error)
  }, [dispatch, ticketId])

  useEffect(() => {
    if (!ticket) {
      return
    }

    setRating(ticket.rating || 5)
    setAssignmentDraft({
      assignedTo: ticket.assignedTo?._id || '',
      status: ticket.status === 'escalated' ? 'escalated' : 'in-progress',
    })
  }, [ticket])

  useEffect(() => {
    if (user.role !== 'admin') {
      return
    }

    axios
      .get('/api/users', {
        headers: { Authorization: `Bearer ${user.token}` },
      })
      .then((response) => setStaffList(response.data.filter((entry) => entry.role === 'it_staff')))
      .catch(() => {})
  }, [user])

  const slaTimeLeft = useMemo(() => {
    if (!ticket?.slaDueAt || ['resolved', 'closed'].includes(ticket.status)) {
      return 'Completed'
    }

    const remaining = new Date(ticket.slaDueAt).getTime() - Date.now()

    if (remaining <= 0) {
      return 'SLA breached'
    }

    const hours = Math.floor(remaining / (60 * 60 * 1000))
    const minutes = Math.floor((remaining % (60 * 60 * 1000)) / (60 * 1000))
    return `${hours}h ${minutes}m left`
  }, [ticket])

  if (!ticket) {
    return <Spinner />
  }

  const addComment = (event) => {
    event.preventDefault()
    dispatch(createNote({ noteText, ticketId }))
      .unwrap()
      .then(() => {
        setNoteText('')
        toast.success('Comment added')
      })
      .catch(toast.error)
  }

  const setStatus = (status) => {
    dispatch(updateTicket({ ticketId, ticketData: { status } }))
      .unwrap()
      .then(() => toast.success(`Ticket moved to ${status}`))
      .catch(toast.error)
  }

  const submitAssignment = () => {
    if (!assignmentDraft.assignedTo) {
      toast.error('Select an IT staff member first')
      return
    }

    dispatch(
      assignTicket({
        ticketId,
        assignedTo: assignmentDraft.assignedTo,
        status: assignmentDraft.status,
      })
    )
      .unwrap()
      .then(() => toast.success('Assignment updated'))
      .catch(toast.error)
  }

  const escalate = () => {
    dispatch(escalateTicket({ ticketId, reason: 'Escalated from ticket detail view' }))
      .unwrap()
      .then(() => toast.success('Ticket escalated'))
      .catch(toast.error)
  }

  const submitRating = () => {
    dispatch(rateTicket({ ticketId, rating }))
      .unwrap()
      .then(() => toast.success('Rating submitted'))
      .catch(toast.error)
  }

  const actions = (
    <>
      {user.role === 'it_staff' && ticket.status === 'open' && (
        <button className='btn' onClick={() => setStatus('in-progress')}>
          Start
        </button>
      )}
      {user.role === 'it_staff' && ['in-progress', 'escalated'].includes(ticket.status) && (
        <button className='btn' onClick={() => setStatus('resolved')}>
          Resolve
        </button>
      )}
      {user.role === 'admin' && ticket.status === 'resolved' && (
        <button className='btn' onClick={() => setStatus('closed')}>
          Close
        </button>
      )}
      {user.role !== 'employee' && !['resolved', 'closed', 'escalated'].includes(ticket.status) && (
        <button className='btn btn-reverse' onClick={escalate}>
          Escalate
        </button>
      )}
    </>
  )

  return (
    <AppShell
      title={ticket.title}
      subtitle={`${ticket.category} / ${ticket.priority} / ${ticket.status}`}
      actions={actions}
    >
      <section className='detail-grid'>
        <article className='work-panel'>
          <div className='panel-heading'>
            <h2>Ticket overview</h2>
            <p>Workflow, assignment, asset reference, and SLA status.</p>
          </div>
          <div className='detail-list'>
            <span>Created At: {new Date(ticket.createdAt).toLocaleString()}</span>
            <span>Assigned To: {ticket.assignedTo?.name || 'Unassigned'}</span>
            <span>Escalated To: {ticket.escalatedTo?.name || 'Not escalated'}</span>
            <span>Escalated By: {ticket.escalatedBy?.name || '—'}</span>
            <span>
              Asset:{' '}
              {ticket.asset ? (
                <Link to={`/assets/${ticket.asset.assetId}`} className='inline-link'>
                  {ticket.asset.assetId}
                </Link>
              ) : (
                ticket.assetId || 'None linked'
              )}
            </span>
            <span>SLA Time Left: {slaTimeLeft}</span>
            <span>Resolved At: {ticket.resolvedAt ? new Date(ticket.resolvedAt).toLocaleString() : 'Pending'}</span>
            <span>Closed At: {ticket.closedAt ? new Date(ticket.closedAt).toLocaleString() : 'Pending'}</span>
          </div>
          <div className='ticket-desc'>
            <h3>Description</h3>
            <p>{ticket.description}</p>
          </div>
          {user.role === 'admin' && (
            <div className='reassign-box'>
              <label htmlFor='reassign'>Reassign or escalate</label>
              <div className='assignment-inline'>
                <select
                  id='reassign'
                  className='mini-select'
                  value={assignmentDraft.assignedTo}
                  onChange={(event) =>
                    setAssignmentDraft((current) => ({
                      ...current,
                      assignedTo: event.target.value,
                    }))
                  }
                >
                  <option value=''>Select staff</option>
                  {staffList.map((staff) => (
                    <option key={staff._id} value={staff._id}>
                      {staff.name}
                    </option>
                  ))}
                </select>
                <select
                  className='mini-select'
                  value={assignmentDraft.status}
                  onChange={(event) =>
                    setAssignmentDraft((current) => ({
                      ...current,
                      status: event.target.value,
                    }))
                  }
                >
                  <option value='in-progress'>Reassign</option>
                  <option value='escalated'>Escalate</option>
                </select>
                <button className='btn btn-sm' onClick={submitAssignment}>
                  Submit
                </button>
              </div>
            </div>
          )}
          {user.role === 'employee' && ['resolved', 'closed'].includes(ticket.status) && (
            <div className='rating-box'>
              <label htmlFor='rating'>Rate this resolution</label>
              <select
                id='rating'
                value={rating}
                onChange={(event) => setRating(Number(event.target.value))}
              >
                {[1, 2, 3, 4, 5].map((value) => (
                  <option key={value} value={value}>
                    {value} stars
                  </option>
                ))}
              </select>
              <button className='btn btn-sm' onClick={submitRating}>
                Submit Rating
              </button>
            </div>
          )}
        </article>

        <article className='work-panel'>
          <div className='panel-heading'>
            <h2>Status history</h2>
          </div>
          <div className='timeline'>
            {ticket.history?.map((entry, index) => (
              <div key={`${ticket._id}-${index}`} className='timeline-item'>
                <strong>{entry.action}</strong>
                <small>{new Date(entry.performedAt).toLocaleString()}</small>
                <p>{entry.message}</p>
              </div>
            ))}
          </div>
        </article>
      </section>

      {ticket.asset && (
        <section className='detail-grid'>
          <article className='work-panel'>
            <div className='panel-heading'>
              <h2>Linked asset</h2>
            </div>
            <div className='detail-list'>
              <span>Asset ID: {ticket.asset.assetId}</span>
              <span>Type: {ticket.asset.type}</span>
              <span>Failure Count: {ticket.asset.failureCount}</span>
              <span>
                Replacement Recommended: {ticket.asset.failureCount > 3 ? 'Yes' : 'No'}
              </span>
            </div>
          </article>
        </section>
      )}

      <section className='detail-grid'>
        <article className='work-panel'>
          <div className='panel-heading'>
            <h2>Comments</h2>
          </div>
          <form onSubmit={addComment} className='form compact-form'>
            <div className='form-group'>
              <textarea
                name='noteText'
                value={noteText}
                onChange={(event) => setNoteText(event.target.value)}
                placeholder='Write a comment or update.'
              />
            </div>
            <button className='btn btn-sm' type='submit'>
              Add Comment
            </button>
          </form>
          <div className='notes-stack'>
            {notes?.map((note) => (
              <NoteItem key={note._id} note={note} />
            ))}
          </div>
        </article>
      </section>
    </AppShell>
  )
}

export default Ticket
