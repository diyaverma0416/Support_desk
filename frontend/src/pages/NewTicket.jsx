import { useEffect, useState } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { createTicket } from '../features/tickets/ticketSlice'
import { getAssets } from '../features/assets/assetSlice'
import AppShell from '../components/AppShell'

function NewTicket() {
  const { user } = useSelector((state) => state.auth)
  const { assets } = useSelector((state) => state.assets)
  const [formData, setFormData] = useState({
    title: '',
    category: 'Laptop',
    priority: 'low',
    assetId: '',
    description: '',
  })
  const dispatch = useDispatch()
  const navigate = useNavigate()

  useEffect(() => {
    dispatch(getAssets())
  }, [dispatch])

  const onChange = (event) => {
    setFormData((current) => ({
      ...current,
      [event.target.name]: event.target.value,
    }))
  }

  const onSubmit = (event) => {
    event.preventDefault()
    dispatch(createTicket(formData))
      .unwrap()
      .then((ticket) => {
        toast.success('Ticket created and auto-assigned')
        navigate(`/ticket/${ticket._id}`)
      })
      .catch(toast.error)
  }

  return (
    <AppShell
      title='Create support ticket'
      subtitle='Submit an IT issue with category, priority, and linked asset context.'
    >
      <section className='form-panel'>
        <div className='panel-heading'>
          <h2>Requester details</h2>
          <p>
            {user.name} / {user.employeeId} / {user.email}
          </p>
        </div>
        <form onSubmit={onSubmit} className='form'>
          <div className='form-group'>
            <label htmlFor='title'>Title</label>
            <input
              id='title'
              name='title'
              value={formData.title}
              onChange={onChange}
              placeholder='Laptop not booting after update'
              required
            />
          </div>
          <div className='form-row'>
            <div className='form-group'>
              <label htmlFor='category'>Category</label>
              <select id='category' name='category' value={formData.category} onChange={onChange}>
                <option value='Laptop'>Laptop</option>
                <option value='ERP'>ERP</option>
                <option value='Software'>Software</option>
                <option value='Network'>Network</option>
              </select>
            </div>
            <div className='form-group'>
              <label htmlFor='priority'>Priority</label>
              <select id='priority' name='priority' value={formData.priority} onChange={onChange}>
                <option value='low'>Low</option>
                <option value='medium'>Medium</option>
                <option value='high'>High</option>
              </select>
            </div>
          </div>
          <div className='form-group'>
            <label htmlFor='assetId'>Asset</label>
            <select id='assetId' name='assetId' value={formData.assetId} onChange={onChange}>
              <option value=''>No asset linked</option>
              {assets.map((asset) => (
                <option key={asset._id} value={asset.assetId}>
                  {asset.assetId} / {asset.assignedUser?.name || 'Unassigned'}
                </option>
              ))}
            </select>
          </div>
          <div className='form-group'>
            <label htmlFor='description'>Description</label>
            <textarea
              id='description'
              name='description'
              value={formData.description}
              onChange={onChange}
              placeholder='Describe the incident, symptoms, and impact.'
              required
            />
          </div>
          <button className='btn btn-block' type='submit'>
            Submit Ticket
          </button>
        </form>
      </section>
    </AppShell>
  )
}

export default NewTicket
