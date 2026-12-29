var assert = require('assert');
var common = require('../../common');

var cluster = common.createPoolCluster({canRetry: false});
var server  = common.createFakeServer();

var connCount = 0;
var failures  = [];

cluster.on('nodeError', function (id, err) {
  assert.equal(id, 'MASTER');
  failures.push(err);
});

server.listen(0, function (err) {
  assert.ifError(err);

  var poolConfig = common.getTestConfig({port: server.port()});
  cluster.add('MASTER', poolConfig);

  cluster.getConnection('MASTER', function (err) {
    assert.ok(err);
    assert.equal(err.code, 'ER_ACCESS_DENIED_ERROR');
    assert.equal(err.fatal, true);
    assert.equal(connCount, 1);
    assert.equal(failures.length, 1);
    assert.strictEqual(failures[0], err);

    cluster.end(function (err) {
      assert.ifError(err);
      server.destroy();
    });
  });
});

server.on('connection', function (conn) {
  connCount += 1;
  conn.deny();
});
