// clamav-stub.groovy: TEST ONLY. Starts, inside the Jahia JVM, a minimal ClamAV daemon on
// 127.0.0.1:3310, the default host and port of clamav-filter. The test lab has no ClamAV, and
// clamav-filter is fail-closed: once it starts, every multipart request, provisioning calls
// included, gets HTTP 503 until a daemon answers.
//
// The stub speaks the part of the clamd protocol that clamav-filter uses: "zPING\0" gets "PONG",
// and "zINSTREAM\0" (chunks with a 4-byte length, ending on a zero length) gets "stream: OK", or
// "stream: Eicar-Test-Signature FOUND" when the stream holds the EICAR test string. It replies, then
// closes the connection, as clamd does. A second run finds the port taken and leaves it as it is.
import java.nio.charset.StandardCharsets

def HOST = "127.0.0.1"
def PORT = 3310
// Built from two halves: each test manifest uploads this script, and clamav-filter scans it. A
// literal marker would make the stub flag its own source and refuse the call.
def EICAR_MARKER = "EICAR-STANDARD-" + "ANTIVIRUS-TEST-FILE"
def logger = org.slf4j.LoggerFactory.getLogger("clamav-stub.groovy")

// A search with closures takes 28 seconds for the 33 MB of the package, and clamav-filter waits 20
// seconds only. ISO-8859-1 gives one character for each byte.
def contains = { byte[] data, String marker ->
    new String(data, StandardCharsets.ISO_8859_1).contains(marker)
}

def readCommand = { InputStream input ->
    def command = new ByteArrayOutputStream()
    int b
    while ((b = input.read()) > 0 && b != 10 && command.size() < 64) {
        command.write(b)
    }
    command.toString("US-ASCII")
}

def readStream = { DataInputStream input ->
    def data = new ByteArrayOutputStream()
    int length
    while ((length = input.readInt()) > 0) {
        byte[] chunk = new byte[length]
        input.readFully(chunk)
        data.write(chunk)
    }
    data.toByteArray()
}

def serve = { Socket socket ->
    socket.withCloseable {
        socket.soTimeout = 30000
        def input = new DataInputStream(new BufferedInputStream(socket.inputStream))
        def command = readCommand(input)
        def reply
        if (command == "zPING" || command == "nPING") {
            reply = "PONG"
        } else if (command == "zINSTREAM" || command == "nINSTREAM") {
            byte[] data = readStream(input)
            reply = contains(data, EICAR_MARKER) ? "stream: Eicar-Test-Signature FOUND" : "stream: OK"
        } else {
            reply = "UNKNOWN COMMAND"
        }
        logger.info("clamav-stub: {} -> {}", command, reply)
        socket.outputStream.write("${reply}\u0000".getBytes(StandardCharsets.US_ASCII))
        socket.outputStream.flush()
    }
}

ServerSocket server
try {
    server = new ServerSocket(PORT, 50, InetAddress.getByName(HOST))
} catch (BindException ignored) {
    setResult("clamav-stub: ${HOST}:${PORT} is already taken, the stub runs already")
    return
}
def thread = new Thread({
    while (!server.closed) {
        try {
            def socket = server.accept()
            Thread.start("clamav-stub-connection") {
                try { serve(socket) } catch (Exception e) { logger.warn("clamav-stub: {}", e.toString()) }
            }
        } catch (Exception e) {
            logger.warn("clamav-stub: accept failed: {}", e.toString())
        }
    }
} as Runnable, "clamav-stub")
thread.daemon = true
thread.start()
setResult("clamav-stub: listening on ${HOST}:${PORT}")
