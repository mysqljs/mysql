var assert = require('assert');
var common = require('../../common');

var cluster   = common.createPoolCluster();
var connCount = 0;
var failures  = [];
var server    = common.createFakeServer();

cluster.on('nodeError', function (id, err) {
  assert.equal(err.code, 'ER_ACCESS_DENIED_ERROR');
  failures.push(id);
});

server.on('connection', function (conn) {
  if (++connCount < 3) {
    conn.deny();
  } else {
    conn.handshake();
  }
});

server.listen(0, function (err) {
  assert.ifError(err);

  var poolConfig = common.getTestConfig({port: server.port()});
  cluster.add('SLAVE1', poolConfig);
  cluster.add('SLAVE2', poolConfig);

  cluster.of('SLAVE*', 'RR').query('SELECT 1', function (err, rows) {
    assert.ifError(err);
    assert.equal(rows[0]['1'], 1);
    assert.equal(connCount, 3);
    assert.deepEqual(failures, ['SLAVE1', 'SLAVE2']);

    cluster.end(function (err) {
      assert.ifError(err);
      server.destroy();
    });
  });
});
