// app.json holds the settings. This only adds the folder the web app is served from,
// when there is one: BASE_URL=/uplink npm run web:build
module.exports = ({ config }) => (process.env.BASE_URL ? { ...config, experiments: { ...config.experiments, baseUrl: process.env.BASE_URL } } : config);
