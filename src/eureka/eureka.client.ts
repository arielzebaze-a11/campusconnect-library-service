import { Eureka } from 'eureka-js-client';

export function registerWithEureka(port: number) {
  const eurekaHost = process.env.EUREKA_HOST || 'campus-eureka-server';
  const eurekaPort = Number(process.env.EUREKA_PORT || 8761);
  const hostName = process.env.HOSTNAME || 'library-service';

  const client = new Eureka({
    instance: {
      app: 'LIBRARY-SERVICE',
      instanceId: `${hostName}:library-service:${port}`,
      hostName: 'library-service',
      ipAddr: 'library-service',
      port: {
        $: port,
        '@enabled': true,
      },
      vipAddress: 'library-service',
      statusPageUrl: `http://library-service:${port}/api/library/health`,
      healthCheckUrl: `http://library-service:${port}/api/library/health`,
      dataCenterInfo: {
        '@class': 'com.netflix.appinfo.InstanceInfo$DefaultDataCenterInfo',
        name: 'MyOwn',
      },
    },
    eureka: {
      host: eurekaHost,
      port: eurekaPort,
      servicePath: '/eureka/apps/',
      maxRetries: 15,
      requestRetryDelay: 3000,
    },
  });

  client.start((error) => {
    if (error) {
      console.error('Eureka registration error:', error.message);
    } else {
      console.log('LIBRARY-SERVICE successfully registered with Eureka');
    }
  });
}
