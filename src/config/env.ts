import Config from 'react-native-config'

console.log('FULL CONFIG:', Config)

// API_BASE_URL=http://10.0.2.2:8000/api
// API_BASE_URL=https://academy.exonovatech.com/api/

export const ENV = {
  API_BASE_URL: Config.API_BASE_URL ?? 'https://academy.exonovatech.com/api/',
  APP_ENV: Config.APP_ENV ?? 'development',
}

export const IS_DEV = ENV.APP_ENV === 'development'
