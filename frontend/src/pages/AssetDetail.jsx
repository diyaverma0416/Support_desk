import { useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { useParams } from 'react-router-dom'
import AppShell from '../components/AppShell'
import Spinner from '../components/Spinner'
import { getAsset } from '../features/assets/assetSlice'

function AssetDetail() {
  const { assetId } = useParams()
  const dispatch = useDispatch()
  const { asset } = useSelector((state) => state.assets)

  useEffect(() => {
    dispatch(getAsset(assetId))
  }, [dispatch, assetId])

  if (!asset || asset.assetId !== assetId) {
    return (
      <AppShell title='Asset detail' subtitle='Loading repair history and failure analysis.'>
        <Spinner />
      </AppShell>
    )
  }

  return (
    <AppShell
      title={asset.assetId}
      subtitle={`${asset.type} / ${asset.assignedUser?.name || 'Unassigned employee'}`}
    >
      <section className='detail-grid'>
        <article className='work-panel'>
          <div className='panel-heading'>
            <h2>Asset summary</h2>
          </div>
          <div className='detail-list'>
            <span>Assigned User: {asset.assignedUser?.name || 'Unassigned'}</span>
            <span>Assigned Staff: {asset.assignedStaff?.name || 'Unassigned'}</span>
            <span>Failure Count: {asset.failureCount}</span>
            <span>Purchase Date: {asset.purchaseDate ? new Date(asset.purchaseDate).toLocaleDateString() : 'Unknown'}</span>
            <span>
              Replacement Recommended: {asset.replacementRecommended ? 'Yes' : 'No'}
            </span>
          </div>
        </article>
        <article className='work-panel'>
          <div className='panel-heading'>
            <h2>Previous issues</h2>
          </div>
          <div className='timeline'>
            {asset.repairHistory?.length ? (
              asset.repairHistory.map((entry, index) => (
                <div key={`${asset.assetId}-${index}`} className='timeline-item'>
                  <strong>{entry.issue}</strong>
                  <small>
                    Logged {new Date(entry.date || entry.repairedAt || Date.now()).toLocaleString()} / Resolved{' '}
                    {entry.resolvedAt || entry.repairedAt
                      ? new Date(entry.resolvedAt || entry.repairedAt).toLocaleString()
                      : 'Pending'}
                  </small>
                  <p>Ticket: {entry.ticketId || entry.ticket || 'N/A'}</p>
                </div>
              ))
            ) : (
              <p className='empty-state'>No repair history yet.</p>
            )}
          </div>
        </article>
      </section>
    </AppShell>
  )
}

export default AssetDetail
