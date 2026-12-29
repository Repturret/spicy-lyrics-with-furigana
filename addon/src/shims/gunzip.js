// A server may send the .gz files as content encoding, in which case the browser has already
// unpacked them. Unpack only what still starts with the gzip header.
const real = require("../../node_modules/zlibjs/bin/gunzip.min.js");

function Gunzip(data) {
  this.decompress = () =>
    data[0] === 0x1f && data[1] === 0x8b ? new real.Zlib.Gunzip(data).decompress() : data;
}

module.exports = { Zlib: { Gunzip } };
