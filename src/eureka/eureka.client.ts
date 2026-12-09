import { Eureka } from 'eureka-js-client';

export function registerWithEureka(port: number) {
  if (process.env.EUREKA_ENABLED === 'false') {
    console.log('Eureka registration disabled (EUREKA_ENABLED=false)');
    return;
  }

  const hostName =
    process.env.EUREKA_INSTANCE_HOSTNAME ||
    process.env.RENDER_EXTERNAL_HOSTNAME ||
    'campusconnect-library-service.onrender.com';

  const isHttps = hostName.includes('onrender.com');
  const serviceUrl =
    process.env.EUREKA_SERVER_URL ||
    'https://campusconnect-eureka-server.onrender.com/eureka/apps/';

  const client = new Eureka({
    instance: {
      app: 'LIBRARY-SERVICE',
      hostName,
      ipAddr: '127.0.0.1',
      statusPageUrl: isHttps
        ? `https://${hostName}/api/library/health`
        : `http://${hostName}:${port}/api/library/health`,
      healthCheckUrl: isHttps
        ? `https://${hostName}/api/library/health`
        : `http://${hostName}:${port}/api/library/health`,
      port: {
        $: isHttps ? 443 : port,
        '@enabled': !isHttps,
      },
      securePort: {
        $: 443,
        '@enabled': isHttps,
      },
      vipAddress: 'LIBRARY-SERVICE',
      dataCenterInfo: {
        '@class': 'com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo',
        name: 'MyOwn',
      },
    },
    eureka: {
      serviceUrls: {
        default: [serviceUrl.endsWith('/') ? serviceUrl : `${serviceUrl}/`],
      },
      registerWithEureka: true,
      fetchRegistry: false,
    },
  });

  client.start((err) => {
    if (err) {
      console.warn('Eureka registration warning:', err.message);
    } else {
      console.log(`LIBRARY-SERVICE registered with Eureka at ${serviceUrl}`);
    }
  });
}
