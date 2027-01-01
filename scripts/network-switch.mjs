// A local proxy that carries all network traffic of a Chrome and can be cut off. Unlike
// the offline emulation of the DevTools, this also covers the service worker.
import { createServer, request as httpRequest } from "node:http";
import { connect } from "node:net";

/** Starts the proxy. It only lets connections to the host of `url` through. */
export async function startNetworkSwitch(url) {
  const { hostname } = new URL(url);
  const sockets = new Set();

  const proxy = createServer((request, response) => {
    const target = new URL(request.url);

    if (target.hostname !== hostname) {
      response.writeHead(403).end();

      return;
    }

    const { method, headers } = request;
    const upstream = httpRequest(target, { method, headers }, (answer) => {
      response.writeHead(answer.statusCode, answer.headers);
      answer.pipe(response);
    });
    upstream.on("error", () => response.destroy());
    request.pipe(upstream);
  });

  // HTTPS: passes the encrypted bytes on.
  proxy.on("connect", (request, client, head) => {
    const target = new URL(`https://${request.url}`);
    client.on("error", () => client.destroy());

    if (target.hostname !== hostname) {
      client.end("HTTP/1.1 403 Forbidden\r\n\r\n");

      return;
    }

    const upstream = connect(Number(target.port || 443), target.hostname, () => {
      client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
      upstream.write(head);
      upstream.pipe(client);
      client.pipe(upstream);
    });
    upstream.on("error", () => client.destroy());
    client.on("close", () => upstream.destroy());
  });

  proxy.on("connection", (socket) => {
    sockets.add(socket);
    socket.on("close", () => sockets.delete(socket));
  });

  await new Promise((listening) => proxy.listen(0, "127.0.0.1", listening));

  return {
    /** Arguments that make Chrome send everything through the proxy, localhost included. */
    chromeArgs: [
      `--proxy-server=http://127.0.0.1:${proxy.address().port}`,
      "--proxy-bypass-list=<-loopback>",
    ],
    /** Ends all connections and accepts no new ones. */
    cutOff: async () => {
      const closed = new Promise((done) => proxy.close(done));

      for (const socket of sockets) socket.destroy();

      await closed;
    },
  };
}
