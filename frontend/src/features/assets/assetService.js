import axios from 'axios'

// Use CRA proxy (`frontend/package.json -> proxy`) in Docker/local dev.
const API_URL = '/api/assets/'

const authConfig = (token) => ({
  headers: {
    Authorization: `Bearer ${token}`,
  },
})

const getAssets = async (params, token) => {
  const response = await axios.get(API_URL, {
    ...authConfig(token),
    params,
  })
  return response.data
}

const getAsset = async (assetId, token) => {
  const response = await axios.get(API_URL + assetId, authConfig(token))
  return response.data
}

const assetService = {
  getAssets,
  getAsset,
}

export default assetService
