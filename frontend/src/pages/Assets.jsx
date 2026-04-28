import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import AppShell from '../components/AppShell'
import Spinner from '../components/Spinner'
import { getAssets } from '../features/assets/assetSlice'

function Assets() {
  const dispatch = useDispatch()
  const { assets, isLoading } = useSelector((state) => state.assets)
  const [search, setSearch] = useState('')

  useEffect(() => {
    dispatch(getAssets({ search }))
  }, [dispatch, search])

  if (isLoading) {
    return (
      <AppShell title='Assets' subtitle='Asset inventory and repair history linked to support work.'>
        <Spinner />
      </AppShell>
    )
  }

  return (
    <AppShell title='Assets' subtitle='Search by asset ID or employee name, then open the asset timeline.'>
      <section className='filters-panel single'>
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder='Search asset ID or employee name'
        />
      </section>

      {assets.length ? (
        <section className='table-panel'>
          <div className='table-head asset-table'>
            <span>Asset ID</span>
            <span>Assigned User</span>
            <span>Type</span>
            <span>Failure Count</span>
            <span>Actions</span>
          </div>
          {assets.map((asset) => (
            <div key={asset._id} className='table-row asset-table'>
              <span>{asset.assetId}</span>
              <span>{asset.assignedUser?.name || 'Unassigned'}</span>
              <span>{asset.type}</span>
              <span>{asset.failureCount}</span>
              <span className='row-actions'>
                <Link className='btn btn-sm btn-reverse' to={`/assets/${asset.assetId}`}>
                  Open
                </Link>
              </span>
            </div>
          ))}
        </section>
      ) : (
        <section className='work-panel'>
          <div className='panel-heading'>
            <h2>No assets found</h2>
            <p>The asset inventory is empty for this workspace.</p>
          </div>
        </section>
      )}
    </AppShell>
  )
}

export default Assets
