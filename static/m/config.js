self.__uv$config = {
    prefix: '/a/',
    bare: '/o/',
    encodeUrl:  Ultraviolet.codec.xor.encode,
    decodeUrl: Ultraviolet.codec.xor.decode,
    handler: '/m/handler.js?v=5',
    bundle: '/m/bundle.js?v=5',
    config: '/m/config.js?v=5',
    sw: '/m/sw.js?v=5',
};