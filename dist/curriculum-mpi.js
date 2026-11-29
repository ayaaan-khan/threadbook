// Load after content.js and practice.js, before app.js. Original teaching examples.
// Course coverage: IISc MPI-1.pdf, PDF pages 6, 15-17, 21, 23-27, 30-31, 36-39.
const MPI_COURSE = ['IISc · Principles of Message Passing and MPI','https://cds.iisc.ac.in/wp-content/uploads/MPI-1.pdf'];
Object.assign(GLOSSARY,{
 'send mode':['Send mode','The completion rules for sending: standard may use internal buffering, buffered uses attached user storage, synchronous needs a matching receive to start, and ready requires that receive already to be posted.','mpi-tools'],
 'message status':['Message status','Information returned by a receive or probe, including the actual source and tag. MPI_Get_count interprets the received amount using a specified datatype.','mpi-tools'],
 'request':['MPI request','A handle for an initiated operation. Completing an ordinary nonpersistent request with Wait or a successful Test releases it and sets its handle to MPI_REQUEST_NULL. Freeing an active request does not complete its communication.','mpi-tools'],
 'allgather':['Allgather','Collect every rank’s separate contribution at every rank. Allgatherv supports different contribution sizes; neither operation combines the values by summation.','mpi-patterns'],
 'alltoall':['Alltoall','An exchange where each rank supplies a separate block for each destination and receives a block from every source. The count argument is per peer.','mpi-patterns'],
 'reduce scatter':['Reduce-scatter','Combine corresponding entries of full contribution vectors, then distribute consecutive segments of the reduced vector among ranks. Every rank contributes to every output segment.','mpi-patterns'],
 'prefix scan':['Prefix scan','A rank-ordered partial reduction. With an inclusive sum, rank r gets the sum of contributions from ranks 0 through r, including its own.','mpi-patterns'],
 'histogram':['Histogram','A compact count of how many input values fall into each named interval or category. Each category is a bin.','mpi-patterns'],
 'histogram bin':['Histogram bin','One category in a histogram. Its count records how many input values map to that category.','mpi-patterns'],
 'processing epoch':['Processing epoch','One agreed batch of work across all ranks. Even a rank with no items in a batch must join its collective with zero counts.','mpi-patterns']
 ,'virtual process topology':['Virtual process topology','A communicator can describe logical coordinates or neighbor relationships among ranks. It helps programs name neighbors; it does not guarantee that those ranks occupy matching physical network locations.','mpi-patterns']
});

LESSONS.push(
 {id:'mpi-tools',group:'Working in parallel',title:'Choose when to send. Know what has finished.',short:'Send modes, status & request completion',desc:'Receive changing message sizes and release buffers only after completion.',accent:'blue',body:
 p(`A worker may discover ten results today and none tomorrow. Its coordinator needs more than a fixed-size receive: it needs to identify the message, learn its size, allocate storage, and process results as they finish. These tools extend the same matching and buffer rules you already know. The examples here use a single MPI-calling thread, ordinary nonpersistent requests, and successful MPI operations.`)+
 h('A send mode changes the promise')+
 p(`A ${term('send mode')} is separate from whether a call is blocking. MPI_Send is standard mode: completion makes the application buffer reusable, but may depend on a matching receive. MPI_Ssend is synchronous: completion additionally establishes that the matching receive has started. It does not establish that the receiver has returned from its receive call. Neither promise means the receiver has processed the data.`)+
 p('MPI_Bsend is buffered mode. Before calling it, attach sufficient user storage with MPI_Buffer_attach. Budget the packed size from MPI_Pack_size plus MPI_BSEND_OVERHEAD for each simultaneously outstanding buffered message. The original data buffer becomes reusable when Bsend returns; attached storage can remain occupied. Insufficient attached space is an error, so repeatedly reusing one application array does not eliminate this storage requirement. Detach the buffer before freeing its allocation; MPI_Buffer_detach waits until MPI can release it.')+
 worked('Two buffered messages have pack-size bounds 120 and 200 bytes. What attached capacity suffices?', ['Reserve 120 + MPI_BSEND_OVERHEAD for the first message.','Reserve 200 + MPI_BSEND_OVERHEAD for the second if both may remain outstanding.'], '320 + 2 × MPI_BSEND_OVERHEAD bytes suffices for these two messages under this model. The overhead constant belongs to the MPI implementation; do not substitute an assumed integer size.')+
 p('MPI_Rsend is ready mode: a matching receive must already be posted when the send begins. Hoping the receiver runs quickly is insufficient. A valid handshake posts Irecv first, then sends a readiness token; the sender receives that token before calling Rsend. Use distinct tags for readiness and payload. Ready mode is an optimization with a precondition, not a repair for cyclic waits.')+
 h('Inspect a message before allocating its destination')+
 p(`A receive count is capacity, rather than a promise that exactly that many elements arrive. Its ${term('message status')} identifies the actual source and tag; MPI_Get_count reports the actual number of entries in the requested datatype, rather than bytes. Use the agreed message datatype. An incompatible size interpretation can yield MPI_UNDEFINED, and a receive that is too small can fail with truncation.`)+
 code('/* Sender protocol: one message of 0..1000000 MPI_INT values. */\nMPI_Status status;\nint n;\nMPI_Probe(MPI_ANY_SOURCE, 40, MPI_COMM_WORLD, &status);\nMPI_Get_count(&status, MPI_INT, &n);\nif (n == MPI_UNDEFINED || n < 0 || n > 1000000)\n    MPI_Abort(MPI_COMM_WORLD, 1);\nint *items = malloc((size_t)(n ? n : 1) * sizeof *items);\nif (!items) MPI_Abort(MPI_COMM_WORLD, 2);\nMPI_Recv(items, n, MPI_INT, status.MPI_SOURCE, status.MPI_TAG,\n         MPI_COMM_WORLD, MPI_STATUS_IGNORE);\n/* Process exactly n items, then free(items). */')+
 p('MPI_Probe waits for a matching message but leaves it unconsumed. Receive from the source and tag it returned, using the same communicator; a fresh wildcard receive might select a different message. This example assumes no other receive consumes the probed message between calls. Concurrent receivers need additional coordination or matched probing. Include mpi.h and stdlib.h, initialize MPI, and ensure allocation sizes fit size_t when adapting the fragment.')+
 h('Respond to completion, rather than rank order')+
 p(`MPI_Test checks one ${term('request')} without waiting for completion. When its flag is false, its status does not provide a completed result and the operation’s buffer restrictions remain. A true flag completes an ordinary request and makes the corresponding received data available or send buffer reusable. You may alternate tests with bounded independent work; this permits overlap without promising background progress during arbitrary computation.`)+
 p('MPI_Waitany completes one active operation and returns its request-array index. When several are eligible, do not assume the lowest index wins. MPI_Waitsome returns one or more completions: statuses[j] describes requests[indices[j]], not necessarily requests[j]. Neither call promises source-rank order. With no active requests, Waitany returns index MPI_UNDEFINED and Waitsome returns outcount MPI_UNDEFINED. Waitall instead waits for the complete set. The Testany, Testsome, and Testall variants check corresponding conditions without waiting.')+
 p('Keep each pending receive in separate storage, process only completed buffers, and retain every unfinished handle. MPI_Request_free sets the handle to MPI_REQUEST_NULL while active communication may continue. It does not release the data buffer or cancel the operation, and removes your ability to wait on that handle. For these examples, keep requests until Wait or Test establishes completion, then reuse or free the buffers.')+
 exercise('Requests 0 and 2 complete together; Waitsome returns indices [2,0]. Which status describes request 2?', 'Pair positions in the returned arrays.', 'statuses[0] describes request 2. statuses[1] describes request 0. Request 1 remains active, so its receive buffer cannot yet be inspected.'),
 sources:sources(MPI_COURSE,MPI('MPI_Bsend'),MPI('MPI_Pack_size'),MPI('MPI_Buffer_detach'),MPI('MPI_Rsend'),MPI('MPI_Ssend'),MPI('MPI_Probe'),MPI('MPI_Get_count'),MPI('MPI_Test'),MPI('MPI_Waitany'),MPI('MPI_Waitsome'),MPI('MPI_Request_free'))},
 {id:'mpi-patterns',group:'Working in parallel',title:'Choose who needs each piece of the answer.',short:'Allgather, alltoall, reduce-scatter & scan',desc:'Use data ownership to design collective communication and matrix-vector products.',accent:'blue',body:
 p('Begin with a picture of the required output at each rank. Does everybody need every separate input? Does each destination need a different piece? Should corresponding contributions be added before distributing them? Or does each rank need only a prefix? These questions distinguish collective operations that can otherwise sound alike. All examples use an intracommunicator, compatible datatypes, separate input/output buffers, and participation by every member in the same collective order.')+
 h('Replicate separate pieces with allgather')+
 p(`MPI_Allgather collects one equal-sized contribution per rank and gives their rank-ordered concatenation to every rank. Unlike Allreduce, it retains separate values. With local values 4, 9, and 2, ${term('allgather')} produces [4,9,2] everywhere, while an Allreduce sum produces 15 everywhere. Allgather’s receive count describes one source’s contribution, so three sources each sending two integers require room for six integers at each receiver.`)+
 p('MPI_Allgatherv permits unequal contributions. Every receiver provides recvcounts and displs arrays describing its destination layout. For a common contiguous layout, use the source counts and their exclusive prefix sums. Displacements are in receive-datatype extents, not bytes. Each source’s send type signature must match the corresponding receive description. This vector variant varies counts and positions; it does not imply a different datatype for every source.')+
 worked('Three ranks hold [8,9], [], and [5,6,7]. Assemble the same vector everywhere.', ['Use receive counts [2,0,3].','Use displacements [0,2,2] in units of the receive datatype’s extent.','All three ranks call Allgatherv, including the empty contributor.'], 'Every rank obtains [8,9,5,6,7]. Allocate space for five entries at every rank and valid local storage for the fragment’s zero-count case. The empty contribution leaves the layout contiguous.')+
 h('Exchange a different block with every destination')+
 p(`With ${term('alltoall')}, the send buffer is ordered by destination and the receive buffer by source. For one integer per peer, rank r might send [10r,10r+1,10r+2]. Rank 1 then receives [1,11,21]. This resembles transposing the ownership of a small matrix: the second entry from every sender becomes the second destination’s incoming vector. Alltoall does not give the entire original collection to everyone.`)+
 code('/* Exactly three ranks; each peer gets one MPI_INT. */\nint send[3] = {10*rank, 10*rank+1, 10*rank+2};\nint recv[3];\nMPI_Alltoall(send, 1, MPI_INT, recv, 1, MPI_INT,\n             MPI_COMM_WORLD);')+
 p('The count 1 is per destination or source, not the total buffer length. Alltoallv generalizes this to peer-specific counts and displacements. Matching sender/receiver type signatures still matter. A handwritten loop in which every rank blocks sending first can deadlock; express the collective directly or design a safe schedule. Many communicating peers also create startup and contention costs, so equal bytes do not imply equal elapsed time.')+
 h('Open the collective black box: three algorithms from the lecture')+
 p('MPI specifies what a collective must do, not which internal algorithm every implementation must use. A library may choose a tree, ring, recursive exchange, hardware-assisted path, or another method based on process count, message size, and machine. The following are clear teaching algorithms from the lecture slides. Their partner pattern is a logical communication schedule; it does not prove that the network cable between two ranks is one physical hop.')+
 h('Synchronize with a butterfly barrier')+
 p('For P=8 ranks numbered 0…7, a hypercube-style butterfly barrier takes log₂P=3 rounds. In round k, rank r exchanges a small arrival token with rank r XOR 2ᵏ. Thus the partner offsets are 1, 2, and 4. The XOR flips one bit of the rank’s binary coordinate each round. Every rank must finish all three exchanges before leaving the barrier.')+
 worked('List the partners for rank 5 in an eight-rank butterfly barrier.', ['Round 0 flips the low bit: 5 XOR 1 = 4.','Round 1 flips the next bit: 5 XOR 2 = 7.','Round 2 flips the high bit: 5 XOR 4 = 1.'], 'Rank 5 exchanges with 4, then 7, then 1. The schedule assumes a power-of-two process count. Use MPI_Barrier in portable application code; this manual pattern is for understanding one possible implementation, not a replacement for the collective on arbitrary communicator sizes.')+
 code('/* Teaching sketch: P must be a power of two; all ranks call it. */\nint token = 1, received;\nfor (int k = 0; k < log2_size; ++k) {\n    int peer = rank ^ (1 << k);\n    MPI_Sendrecv(&token, 1, MPI_INT, peer, 70,\n                 &received, 1, MPI_INT, peer, 70,\n                 comm, MPI_STATUS_IGNORE);\n}')+
 p('Sendrecv makes each round’s exchange safe without assuming eager buffering. A hand-written barrier must also account for failure, communicator membership, message matching, and non-power-of-two sizes; the short sketch intentionally states its teaching assumption.')+
 h('Spread one value with a binomial tree broadcast')+
 p('A tree broadcast lets each informed rank help forward the value. With eight ranks and root 0, round 0 sends 0→1; round 1 sends 0→2 and 1→3; round 2 sends 0→4, 1→5, 2→6, and 3→7. Each round doubles the informed group, so there are log₂P rounds rather than a chain of P−1 forwards. For a nonzero root, translate ranks to root-relative coordinates first.')+
 code('/* Teaching sketch: arbitrary root and communicator size. */\nint rel = (rank - root + size) % size;\nfor (int mask = 1; mask < size; mask *= 2) {\n    if (rel < mask) {\n        int dst_rel = rel + mask;\n        if (dst_rel < size) {\n            int dst = (dst_rel + root) % size;\n            MPI_Send(buf, count, type, dst, 71, comm);\n        }\n    } else if (rel < 2 * mask) {\n        int src = (rel - mask + root) % size;\n        MPI_Recv(buf, count, type, src, 71, comm,\n                 MPI_STATUS_IGNORE);\n    }\n}')+
 p('A receiver forwards only in a later round, after its receive has completed. This binomial tree handles sizes that are not powers of two by omitting nonexistent children. Still call MPI_Bcast in ordinary programs: a tuned MPI library can choose a better tree or a topology-aware algorithm, and the manual version needs careful count, datatype, error, and large-count handling.')+
 h('Schedule all-to-all as pairwise exchanges')+
 p('For P ranks, the lecture’s cyclic schedule uses P rounds. At step s, rank r sends the block for destination (r+s) mod P and receives the block from source (r−s+P) mod P. After P steps, each destination has received one block from every source. For P=4, rank 0 sends to 0, 1, 2, 3 while receiving from 0, 3, 2, 1. The matching pair in every step avoids the unsafe “everyone blocking-sends first” pattern.')+
 code('/* Equal count per peer; send and receive buffers do not overlap. */\nfor (int step = 0; step < size; ++step) {\n    int dst = (rank + step) % size;\n    int src = (rank - step + size) % size;\n    MPI_Sendrecv(sendbuf + dst * count, count, type, dst, 72,\n                 recvbuf + src * count, count, type, src, 72,\n                 comm, MPI_STATUS_IGNORE);\n}')+
 p('The step-zero exchange is the rank’s self block; MPI_Sendrecv handles it when the buffers are distinct. Unequal peer counts need an Alltoallv-style schedule with each pair’s matching send and receive counts. MPI_Alltoall is usually preferable in application code because the library may use a better implementation. The cyclic schedule takes P communication rounds, so it is not automatically fast on every network.')+
 p(`A ${term('virtual process topology')} such as a Cartesian grid or graph communicator can make neighbor calculations clearer. MPI_Cart_create describes logical dimensions and periodic boundaries (a logical torus when every dimension is periodic); MPI_Cart_shift finds coordinate neighbors. MPI does not promise that logical neighbors are physical network neighbors. The lecture’s butterfly schedule is hypercube-like for power-of-two P; it does not present a general torus routing algorithm.`)+
 h('Gather on a d-dimensional hypercube')+
 p('Let P=2ᵈ ranks, numbered by d-bit binary IDs, each contribute m items, and choose rank 0 as root. At stage s, groups of 2ˢ ranks have already combined their rank-ordered data. The group root whose low s bits are zero receives the next 2ˢ-rank block from its partner at rank + 2ˢ. A partner whose bit s is one sends its accumulated block to rank − 2ˢ and stops. After d stages, rank 0 holds all P contributions in rank order. This is a hypercube dimension exchange: each stage pairs IDs that differ in one bit.')+
 worked('Trace the algorithm for four ranks, each holding one item A0, A1, A2 or A3.', ['Stage 0 (mask 1): rank 1 sends A1 to rank 0; rank 3 sends A3 to rank 2. Rank 0 holds [A0,A1], rank 2 holds [A2,A3].','Stage 1 (mask 2): rank 2 sends [A2,A3] to rank 0. Rank 0 now holds [A0,A1,A2,A3].'], 'For P=16, continue with masks 1,2,4,8: four stages. Every receive appends the partner’s consecutive rank interval after the receiver’s current interval.')+
 code('/* P=2^d; m items/rank; buf has room for P*m items. */\nfor (int mask = 1; mask < P; mask *= 2) {\n    if (rank & mask) {\n        int dst = rank - mask;\n        MPI_Send(buf, m * mask, type, dst, 80, comm);\n        break;\n    }\n    int src = rank + mask;\n    if (src < P)\n        MPI_Recv(buf + m * mask, m * mask, type, src, 80, comm,\n                 MPI_STATUS_IGNORE);\n}', 'C/MPI · teaching algorithm fragment')+
 p('The teaching fragment assumes equal counts, rank 0 root, a power-of-two communicator, a buffer large enough for the accumulated interval, and message counts that fit the MPI count type. Other roots can be handled by relabeling ranks relative to the root. A general production program should use MPI_Gather or MPI_Gatherv; the library can choose a topology- and size-aware algorithm. Use MPI_LONG_LONG_INT rather than a compiler-specific datatype name when the items are long long integers.')+
 p('If each rank contributes m items, the root receives m,2m,4m,…,2ᵈ⁻¹m items: d=log₂P rounds and m(P−1) items received on the root’s critical path. Under the Hockney model and an ideal tree with no contention, T≈dα+βm(P−1), where α is message startup and β is transfer cost per item. Since N=mP, the transfer term is Θ(N), while the startup term is Θ(log P). Aggregate traffic across all links is a different measure; do not confuse it with root’s critical path.')+
 h('Combine a vector, then distribute its segments')+
 p(`MPI_Reduce_scatter performs an elementwise reduction of contribution vectors and gives rank r its consecutive segment of length recvcounts[r]. All ranks supply the same recvcounts array; each input contains sum(recvcounts) entries. This ${term('reduce scatter','reduce-scatter')} has no root. A zero output count still requires participation and does not erase that rank’s contribution to the other output segments.`)+
 worked('Two ranks contribute [1,2,3,4] and [10,20,30,40], with counts [1,3].', ['The conceptual elementwise sum is [11,22,33,44].','Rank 0 receives the first one entry; rank 1 receives the following three.'], 'The outputs are [11] and [22,33,44]. This describes the result; an implementation need not first materialize the entire reduced vector at one rank. It differs from splitting each original vector independently.')+
 h('Keep the earlier ranks with a prefix scan')+
 p(`An inclusive ${term('prefix scan')} with MPI_SUM gives rank r the sum from rank 0 through r. Local counts [3,0,4] produce inclusive totals [3,3,7]. Subtracting each local count yields starting offsets [0,3,3], useful for assigning global IDs. MPI_Exscan directly excludes the current rank, but its rank-0 output is undefined and must be assigned an application value such as zero. Use a count type large enough for the total; integer overflow is not repaired by communication.`)+
 h('Let matrix ownership choose the communication')+
 p('For y=A x with dense rows distributed across ranks, each owner needs the full x to compute its local row dot products. If x already has distributed segments, Allgather or Allgatherv assembles it everywhere. Then each rank computes its owned entries of y without reducing those row results. Gather y only if a later consumer needs a central copy. For a column distribution, each rank instead computes partial contributions to many output rows; Reduce_scatter can add those contributions while leaving y distributed.')+
 p('Replicating x costs storage proportional to its full length on every rank. A dense matrix may justify that cost; a sparse matrix may need only selected remote entries. Collective implementations also depend on network and message size. A simple ring allgather forwards one original block per round and needs P−1 exchange rounds to learn the other P−1 blocks, counting the initial local block separately. Use measurements to compare algorithms, while preserving the required output ownership.'),
 sources:sources(MPI_COURSE,MPI('MPI_Allgather'),MPI('MPI_Allgatherv'),MPI('MPI_Alltoall'),MPI('MPI_Alltoallv'),MPI('MPI_Reduce_scatter'),MPI('MPI_Scan'),MPI('MPI_Exscan'))}
);

LESSONS.find(l=>l.id==='mpi-patterns').body +=
 h('Application: update an image histogram across ranks')+
 p(`The NPTEL lecture ${term('histogram')} application motivates this example. Imagine a large image split into tiles, with each ${term('rank')} already holding a different tile. A grayscale pixel has one of 256 values, so bin v counts the pixels whose intensity is v. We want one global count for every intensity without sending every pixel to one machine.`)+
 p('Each rank first counts its own pixels into a private array of 256 integer counters. Then the ranks add matching bins together. For example, with four toy bins, suppose the three private histograms are [1,2,0,0], [1,0,2,2], and [0,1,0,1]. A sum reduction produces [2,3,2,3]. The total is 10, exactly the 3 + 5 + 2 pixels processed by the ranks.')+
 '<figure class="histogram-visual" role="img" aria-label="Three ranks contribute private histogram bins one two zero zero, one zero two two, and zero one zero one. A sum reduction produces global bins two three two three."><div class="histogram-inputs"><div><strong>Rank 0</strong><code>[1, 2, 0, 0]</code></div><div><strong>Rank 1</strong><code>[1, 0, 2, 2]</code></div><div><strong>Rank 2</strong><code>[0, 1, 0, 1]</code></div></div><div class="histogram-reduce">MPI_Reduce · sum each matching bin</div><div class="histogram-output"><strong>Global histogram</strong><code>[2, 3, 2, 3]</code><small>2 + 3 + 2 + 3 = 10 input pixels</small></div><figcaption>Send 256 counts per rank, not every pixel. Real images often have far more pixels than bins.</figcaption></figure>'+
 p('For a final answer needed only by rank 0, MPI_Reduce is the direct operation. If every rank needs the complete histogram—for example, every rank will compute a percentile—use MPI_Allreduce. Allreduce distributes the sum to every rank; it does not assign each rank a different slice. If bins are numerous and each rank should own only some final bins, Reduce_scatter can reduce and distribute those segments.')+
 h('Turn a final reduction into periodic updates')+
 p('A live image pipeline may receive pixels in batches. Instead of waiting for the whole image, each rank counts a batch into a delta histogram. MPI_Ireduce starts combining that batch while the rank prepares its next batch in a second array. Once MPI_Wait completes, rank 0 adds the reduced delta to its running total. Each epoch reports new pixels only, so the cumulative total adds each pixel exactly once.')+
 p('The example assumes each rank already has its own contiguous pixel slice; this is the useful ownership model for image tiles or distributed file reads. The synthetic pixel generator makes the program self-contained. For a production image, replace it with local tile reads. No rank gathers the full image, and there is no message per pixel.')+
 code('#include <mpi.h>\n#include <stdint.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <string.h>\n\n#define BINS 256\n#define BATCH 65536\n#define PIXELS 1000003\n\nstatic void count_batch(const uint8_t *pixels, int n, int epoch,\n                       uint64_t hist[BINS]) {\n    memset(hist, 0, BINS * sizeof hist[0]);\n    int first = epoch * BATCH;\n    int count = first < n ? n - first : 0;\n    if (count > BATCH) count = BATCH;\n    for (int i = 0; i < count; ++i)\n        ++hist[pixels[first + i]];\n}\n\nint main(int argc, char **argv) {\n    MPI_Init(&argc, &argv);\n    int rank, size;\n    MPI_Comm_rank(MPI_COMM_WORLD, &rank);\n    MPI_Comm_size(MPI_COMM_WORLD, &size);\n\n    int base = PIXELS / size, extra = PIXELS % size;\n    int local_n = base + (rank < extra);\n    int offset = rank * base + (rank < extra ? rank : extra);\n    uint8_t *pixels = malloc((size_t)(local_n ? local_n : 1));\n    if (!pixels) MPI_Abort(MPI_COMM_WORLD, 1);\n    for (int i = 0; i < local_n; ++i)\n        pixels[i] = (uint8_t)((17u * (unsigned)(offset + i) + 23u) % BINS);\n\n    int local_epochs = local_n / BATCH + (local_n % BATCH != 0);\n    int epochs = 0;\n    MPI_Allreduce(&local_epochs, &epochs, 1, MPI_INT, MPI_MAX, MPI_COMM_WORLD);\n\n    uint64_t delta[2][BINS] = {{0}}, reduced[2][BINS] = {{0}};\n    uint64_t total[BINS] = {0};\n    if (epochs > 0) count_batch(pixels, local_n, 0, delta[0]);\n    for (int e = 0; e < epochs; ++e) {\n        int current = e % 2, next = 1 - current;\n        MPI_Request request;\n        MPI_Ireduce(delta[current], reduced[current], BINS, MPI_UINT64_T,\n                    MPI_SUM, 0, MPI_COMM_WORLD, &request);\n        if (e + 1 < epochs)\n            count_batch(pixels, local_n, e + 1, delta[next]);\n        MPI_Wait(&request, MPI_STATUS_IGNORE);\n        if (rank == 0)\n            for (int b = 0; b < BINS; ++b)\n                total[b] += reduced[current][b];\n    }\n    if (rank == 0) {\n        uint64_t seen = 0;\n        for (int b = 0; b < BINS; ++b) seen += total[b];\n        printf("Counted %llu pixels\\n", (unsigned long long)seen);\n        for (int b = 0; b < BINS; ++b)\n            if (total[b]) printf("intensity %d: %llu\\n", b,\n                                 (unsigned long long)total[b]);\n    }\n    free(pixels);\n    MPI_Finalize();\n    return 0;\n}')+
 p('The two arrays are deliberate. While epoch e is in flight, count_batch writes epoch e+1 into the other delta array. It does not touch the active send buffer or read the active receive buffer. MPI_Wait makes the current reduced result safe to read and its send buffer safe to reuse. A single buffer would force waiting before counting the next batch, losing this overlap.')+
 p(`All ranks compute the same ${term('processing epoch')} count with MPI_Allreduce. This is essential: collectives on one communicator must be initiated in the same order on every member. A rank with a shorter tile contributes an all-zero delta in later epochs; it still calls MPI_Ireduce. The final partial batch may contain fewer than BATCH pixels.`)+
 p('The example chooses MPI_Reduce because only rank 0 prints and stores the cumulative histogram. Swap it for MPI_Iallreduce if every rank needs each batch result, and let every rank update its own cumulative histogram after Wait. Do not let non-root ranks read the MPI_Reduce receive array; that result is significant only at the root.')+
 h('The details that keep counts correct')+
 p('For an 8-bit grayscale image, indexing hist[pixel] is valid because each pixel is in 0…255. For real-valued data, define the bin edges first. A common rule maps x in [low, high) by floor((x − low) × BINS / (high − low)); handle x = high explicitly by placing it in the final bin, and decide whether out-of-range or missing values are skipped or counted separately. Otherwise the last boundary can produce index BINS, one past the array.')+
 p('Use counters wide enough for the largest possible global sample count. A local counter can be safe while the reduced global counter overflows. MPI_UINT64_T with MPI_SUM is appropriate when the total fits uint64_t. Check the invariant that summing every final bin equals the number of valid pixels processed; it catches dropped batches and duplicate updates.')+
 p('Private per-rank histograms avoid inter-rank contention on hot bins. With OpenMP threads inside each rank, threads still share memory and can race while incrementing the same local bin: give each thread a private histogram, then add those arrays before the MPI reduction. The network work per epoch is proportional to BINS, while scanning costs proportional to local pixels. If BINS is tiny and batches are small, reduction startup can cost more than counting; reduce less often or use one final reduction. If BINS is enormous and sparse, dense vectors waste bandwidth, so aggregate nonzero bins or partition bin ownership.')+
 p('Nonblocking means the call can return before completion; it does not promise that communication progresses while the CPU computes. The implementation may need periodic MPI_Test calls or an enabled progress mechanism. The algorithm stays correct either way; the overlap only improves time when useful counting work actually runs concurrently with the transfer.')+
 LESSONS.find(l=>l.id==='mpi-patterns').sources.push(...sources(['NPTEL · Application: distributed histogram updation','https://www.youtube.com/watch?v=v8r46ZTmlT4&list=PLp6ek2hDcoNBAyEJmxsOowMYNTKsUmTZ8&index=42'],MPI('MPI_Ireduce'),MPI('MPI_Allreduce')));
LESSONS.find(l=>l.id==='mpi-patterns').sources.push({title:'IISc · Parallel Architecture and network topologies',url:'https://cds.iisc.ac.in/wp-content/uploads/ParallelArchitecture.pdf'});

problem('MPI-21','mpi-patterns','Design a streaming distributed histogram',
 p('Three ranks process private pixel lists. Use four bins numbered 0 through 3. Rank 0 has [0,1,1], rank 1 has [0,2,2,3,3], and rank 2 has [1,3]. All values are valid, and all counts fit in uint64_t.'),[
 [3,'Find each local histogram and the global histogram. Check the result against the number of input pixels.',p('The private histograms are rank 0 [1,2,0,0], rank 1 [1,0,2,2], and rank 2 [0,1,0,1]. Summing corresponding bins gives [2,3,2,3]. The bin counts sum to 10, matching the 3 + 5 + 2 input pixels.')],
 [2,'Only rank 0 writes the final histogram to disk. Which collective should combine the bins, and what changes if every rank must compute a percentile?',p('Use MPI_Reduce with MPI_SUM and root 0 for the output-only-at-root case. If every rank needs the combined bins for its percentile calculation, use MPI_Allreduce. Sending every pixel to rank 0 with Gather would move much more data and make rank 0 perform all counting.')],
 [3,'With MPI_Ireduce, rank 1 starts reducing one batch while preparing the next. Which arrays may it write or read before MPI_Wait returns? Why must rank 1 call the collective even if its next batch is empty?',p('Before Wait, rank 1 must leave the active send array unchanged and must not rely on the receive array. It may count the next batch into a different delta array. After Wait, it may reuse the active send array; rank 0 may read that epoch’s reduced result. Every communicator member must initiate matching collectives in the same order, so an empty rank contributes zero counts instead of skipping an epoch.')]
 ],'Reduce private batch histograms, then update the root’s cumulative counts.','Do not use a shared histogram update across ranks or reuse an in-flight MPI buffer.',sources(MPI('MPI_Ireduce'),MPI('MPI_Allreduce')));

problem('MPI-22','mpi-patterns','Trace three collective communication algorithms',
 p('There are eight ranks numbered 0 through 7 unless a part says otherwise. For the barrier, use the lecture’s butterfly schedule: round k exchanges with rank XOR 2^k. For the broadcast, use a binomial tree rooted at 0. For the all-to-all, use the cyclic pairwise schedule with one integer per peer. Treat these as teaching algorithms, not claims about the internal algorithm selected by MPI.'),[
 [3,'List rank 5’s partners in the three butterfly barrier rounds. How many rounds does each rank need?',p('Rank 5 exchanges with 5 XOR 1 = 4, then 5 XOR 2 = 7, then 5 XOR 4 = 1. Every rank completes three rounds, since log₂8=3. The schedule assumes a power-of-two number of ranks. In application code, use MPI_Barrier rather than assuming every communicator size fits this hand-coded pattern.')],
 [3,'For the tree broadcast from rank 0, list the senders and receivers in rounds 0, 1, and 2. Why is it not a linear chain?',p('Round 0: 0 sends to 1. Round 1: 0 sends to 2 and 1 sends to 3. Round 2: 0 sends to 4, 1 to 5, 2 to 6, and 3 to 7. A rank forwards only after it has received the value. The informed population doubles by round, giving three rounds rather than seven serial forwards.')],
 [2,'In pairwise all-to-all with four ranks, what does rank 0 send to and receive from at steps 0 through 3?',p('Using dst=(rank+step) mod 4 and src=(rank−step+4) mod 4, rank 0 sends to 0, 1, 2, 3 and receives from 0, 3, 2, 1. After all four matched exchanges, rank 0 has one block from every source. MPI_Sendrecv expresses each safe pairwise exchange; MPI_Alltoall is the usual application-level call.')]
 ],'Write the partner formula first, then evaluate it for each round.','Do not assume the MPI library must use the same internal algorithm as this teaching schedule.',sources(MPI_COURSE,MPI('MPI_Barrier'),MPI('MPI_Bcast'),MPI('MPI_Alltoall'),MPI('MPI_Sendrecv')));

problem('MPI-23','mpi-patterns','Gather rank-ordered data on a hypercube',
p('P=16 MPI ranks form a four-dimensional hypercube and are numbered 0–15. Every rank contributes m=2 integers in rank order, [r,100+r]. Rank 0 is the root. Use the dimension-by-dimension gather algorithm: at stage s, mask=2^s; a rank with bit s set sends its accumulated block to rank−mask and stops, while a rank with bit s clear receives from rank+mask if that rank exists, appending the block. Assume message counts fit, matching MPI calls complete, and network contention is ignored.'),[
[3,'Give the partner and message size at each stage on rank 0’s path.',p('Stage s=0: rank 0 receives from rank 1, 2 integers. Stage 1: it receives from rank 2, which has accumulated ranks 2–3, 4 integers. Stage 2: it receives from rank 4, containing ranks 4–7, 8 integers. Stage 3: it receives from rank 8, containing ranks 8–15, 16 integers. Rank 0 keeps its own two integers at the beginning of the buffer.')],
[3,'Give rank 0’s final buffer and the overall number of rounds and root-received items.',p('The result in rank order is [0,100,1,101,2,102,3,103,…,15,115]. There are four rounds, d=log₂16=4. Rank 0 receives 2+4+8+16=30 items, equal to m(P−1)=2×15. The complete gathered array has mP=32 items, including the root’s original contribution.')],
[3,'Derive the time under Hockney’s model and generalize to d dimensions.',p('At each root-path round, cost is α plus β times the incoming item count. Thus T=4α+β(2+4+8+16)=4α+30β. For P=2ᵈ ranks with m items each, T=dα+βm(1+2+…+2ᵈ⁻¹)=dα+βm(2ᵈ−1). With N=mP this is dα+βN(1−1/P), under the stated idealized no-contention assumptions. The MPI standard does not require this algorithm; MPI_Gather is the usual application call.')]
], 'At stage s, the partner contributes one already-gathered interval of 2^s ranks.', 'Counting only d rounds omits the fact that message sizes double at every round.');

problem('MPI-17','mpi-tools','Receive a variable-length result and handle completed work',
 p('In a single-threaded MPI receiver, workers send one message of MPI_INT values each using tag 40. Lengths are at most 1,000,000 and fit int. There are no competing receives. MPI operations succeed and sufficient memory is available. One message from rank 3 contains [6,8,10,12].'),[
 [3,'Describe a safe receive sequence when the source and length are initially unknown.',p('Probe MPI_ANY_SOURCE with tag 40 on the intended communicator. Read status.MPI_SOURCE and status.MPI_TAG, and call MPI_Get_count with MPI_INT. Validate the count, allocate that many integers (at least one allocated element if the count is zero), then receive using the exact source/tag and same communicator. Process only after Recv returns. For the stated message the source is 3, count is 4, and the sum is 36.')],
 [2,'Does Probe consume the message? Why not use MPI_ANY_SOURCE again in Recv?',p('Probe leaves the message pending. Another source could also have a matching tag, so a fresh wildcard receive could select a different message with a different size. Receiving from the probed source and tag identifies the intended message under the stated single-threaded, no-competing-receives assumptions.')],
 [3,'Later, three ordinary Irecv requests exist. Test on request 1 returns false; Waitsome then returns outcount=2, indices=[2,0]. What may be processed, and how are statuses paired?',p('The failed Test does not establish completion and its status cannot describe a completed result. After Waitsome, requests 2 and 0 are completed and their buffers may be processed. statuses[0] belongs to request 2 and statuses[1] to request 0. Request 1 remains to be completed with Wait or a successful Test. Ordinary completed handles become MPI_REQUEST_NULL. A later Waitsome with no active handles returns MPI_UNDEFINED for outcount, not a new result.')]
 ],'A probe’s status identifies a particular pending message; completion identifies usable buffers.','Do not confuse an array index returned by Waitsome with a rank or a position in its statuses array.');

problem('MPI-18','mpi-tools','Budget buffered sends and prove readiness',
 p('Rank 0 must send two result messages to rank 1. MPI_Pack_size gives upper bounds 80 and 144 bytes. Let H=MPI_BSEND_OVERHEAD. Both buffered messages may remain outstanding simultaneously. MPI is initialized, arithmetic and allocation sizes fit, and the two application payload buffers are distinct.'),[
 [3,'Give a sufficient attached-buffer size and say when each kind of storage may be reused.',equation('capacity = 80 + H + 144 + H = 224 + 2H bytes')+p('Allocate and attach that capacity before both Bsend calls. Each application payload becomes reusable after its own blocking Bsend returns. The attached allocation may still contain outstanding data. MPI_Buffer_detach must release it before the program frees that allocation; detach may wait. Budgeting only the larger message is insufficient when both can remain pending.')],
 [3,'A replacement uses Rsend. Give a valid readiness handshake, and explain whether a barrier alone suffices.',p('Rank 1 posts the payload Irecv, then sends a readiness token under a different tag. Rank 0 receives the token and only then calls Rsend for the matching payload. Rank 1 waits on its receive before using the data. A barrier alone says that participants entered the barrier; if rank 1 posts Irecv only afterwards, rank 0 could begin Rsend too early. The precondition is an already-posted matching receive, not a likely future receive.')],
 [2,'Would Request_free on an active Isend make its payload safe to overwrite?',p('No. Request_free removes the handle while communication can continue. It neither completes nor cancels the send. Keep the request and complete it with Wait or a successful Test before modifying the payload in this design. A synchronous send also requires the receiver to have initiated a match before send completion, but does not certify that the receiver has finished processing the payload.')]
 ],'Account for every message that can remain buffered at once; establish readiness by program order.','A null handle caused by Request_free is not evidence of completed communication.');

problem('MPI-19','mpi-patterns','Assemble an uneven vector for a row-distributed product',
 p('Three ranks own consecutive rows of A: rank 0 owns [1,2,0,0] and [0,1,3,0], rank 1 owns [0,0,1,4], and rank 2 owns [2,0,0,1]. The input vector x is also distributed: rank 0 owns [2,1], rank 1 owns [], and rank 2 owns [3,4]. Use double throughout.'),[
 [3,'Give the Allgatherv receive counts and displacements, and the vector every rank obtains.',p('Use counts=[2,0,2] and displacements=[0,2,2] on every rank, in units of MPI_DOUBLE’s extent. Each rank contributes its local vector count; every rank receives [2,1,3,4]. Allocate room for four doubles everywhere, with valid storage for the empty contribution. The rootless call is MPI_Allgatherv(local_x, local_n, MPI_DOUBLE, x, counts, displs, MPI_DOUBLE, MPI_COMM_WORLD).')],
 [3,'Compute the local row products and explain whether they require a sum reduction.',mathBlock('Rank 0 computes 1×2+2×1=4 and 1×1+3×3=10.')+
 mathBlock('Rank 1 computes 1×3+4×4=19.')+
 mathBlock('Rank 2 computes 2×2+1×4=8.')+
 p('The distributed output is [4,10] at rank 0, [19] at rank 1, and [8] at rank 2. Each row has a unique owner computing all its terms, so there is no cross-rank sum for that row.')],
 [2,'Rank 0 needs the complete y. Choose its final collective and counts. What changes if only local y is needed?',p('Use Gatherv with output counts [2,1,1] and displacements [0,2,3] at root 0, obtaining [4,10,19,8]. These are output-row counts, distinct from the input-vector counts. If subsequent computation needs only the local output rows, omit this gather and keep y distributed. Replicating x everywhere still costs four doubles per rank in this example.')]
 ],'Input vector ownership and output row ownership are separate layouts.','Allgatherv concatenates pieces; Allreduce would combine matching positions instead.');

problem('MPI-20','mpi-patterns','Trace an exchange, a distributed reduction, and a prefix',
 p('Three ranks participate in three separate collective tasks. All integers and their sums fit int. For Alltoall, rank r supplies [10r,10r+1,10r+2] and sends one integer per destination. For Reduce_scatter, full input vectors are [1,2,3,4], [10,20,30,40], and [100,200,300,400], with recvcounts=[1,2,1]. For Scan, local values are [3,0,4].'),[
 [3,'Give every rank’s Alltoall output and explain both orderings.',p('Rank 0 receives [0,10,20], rank 1 receives [1,11,21], and rank 2 receives [2,12,22]. Sender block j targets rank j; receiver block r comes from source r. Use sendcount=recvcount=1 with MPI_INT, and distinct three-integer send and receive buffers. A count of 3 would describe three integers per peer and exceed the stated buffers.')],
 [3,'Give the reduced vector conceptually and each Reduce_scatter output.',p('The elementwise sum is [111,222,333,444]. Rank 0 receives [111], rank 1 receives [222,333], and rank 2 receives [444]. Every rank supplies all four contribution entries and the same counts array [1,2,1]; no root is supplied. This collective adds corresponding entries before distributing segments, rather than routing an unchanged source block.')],
 [2,'Give the inclusive MPI_SUM Scan outputs and derive zero-based starting offsets.',p('The inclusive sums are [3,3,7]. Subtracting the local values [3,0,4] produces offsets [0,3,3]. Thus the middle rank has an empty range starting at 3 and the last rank begins at 3. An Exscan alternative directly supplies the excluded prefixes on ranks 1 and 2, but rank 0 must explicitly set its offset to 0 because its Exscan output is undefined.')]
 ],'Trace routing, elementwise combination, and prefixes as three different experiments.','A sum over matching vector positions is not the same operation as concatenating vectors.');

const MPI_RING_ALLGATHER=`#include <mpi.h>
#include <stdlib.h>
#include <string.h>

void ring_allgather(const long long *local, long long *all, int count,
                    MPI_Comm ring) {
    int rank, size, left, right;
    MPI_Comm_rank(ring, &rank);
    MPI_Comm_size(ring, &size);
    MPI_Cart_shift(ring, 0, 1, &left, &right);
    memcpy(all + (size_t)rank * count, local,
           (size_t)count * sizeof *local);
    long long *incoming = malloc((size_t)count * sizeof *incoming);
    int origin = rank;
    for (int step = 0; step < size - 1; ++step) {
        MPI_Sendrecv(all + (size_t)origin * count, count, MPI_LONG_LONG_INT,
                     right, 90, incoming, count, MPI_LONG_LONG_INT,
                     left, 90, ring, MPI_STATUS_IGNORE);
        origin = (origin - 1 + size) % size;
        memcpy(all + (size_t)origin * count, incoming,
               (size_t)count * sizeof *incoming);
    }
    free(incoming);
}`;
const MPI_MESH_GATHER=`#include <mpi.h>
#include <stdlib.h>

void mesh_gather(const long long *local, long long *root_result, int count,
                 int rows, int cols, MPI_Comm parent) {
    int dims[2] = {rows, cols}, periods[2] = {0, 0};
    int rank, coords[2];
    MPI_Comm mesh, row_comm, col_comm;
    MPI_Cart_create(parent, 2, dims, periods, 0, &mesh);
    MPI_Comm_rank(mesh, &rank);
    MPI_Cart_coords(mesh, rank, 2, coords);
    MPI_Comm_split(mesh, coords[0], coords[1], &row_comm);
    MPI_Comm_split(mesh, coords[1], coords[0], &col_comm);
    long long *row_data = coords[1] == 0
        ? malloc((size_t)count * cols * sizeof *row_data) : NULL;
    MPI_Gather(local, count, MPI_LONG_LONG_INT,
               row_data, count, MPI_LONG_LONG_INT, 0, row_comm);
    if (coords[1] == 0)
        MPI_Gather(row_data, count * cols, MPI_LONG_LONG_INT,
                   root_result, count * cols, MPI_LONG_LONG_INT, 0, col_comm);
    free(row_data);
    MPI_Comm_free(&col_comm);
    MPI_Comm_free(&row_comm);
    MPI_Comm_free(&mesh);
}`;
LESSONS.find(l=>l.id==='mpi-patterns').body +=
h('Let the network shape the collective schedule')+
p(`A ${term('virtual process topology')} gives ranks coordinates and neighbor relationships. The following algorithms assume a logical topology was created to match the intended ring or mesh links; MPI does not promise that the operating system maps those neighbors onto physically adjacent machines. The existing d-dimensional ${term('hypercube')} gather combines rank intervals along one binary dimension per stage. Here are two more concrete choices: circulate blocks on a one-dimensional periodic ring, or gather first across mesh rows and then along one mesh column.`)+
h('Circulate blocks around a ring or one torus dimension')+
p('In a one-dimensional torus, every rank has a left and right neighbor, including wraparound from the last rank to rank zero. For equal-sized contributions, each round sends the block most recently received to the right and receives the next block from the left. After P−1 rounds every rank has all P contributions. The code assumes `ring` is a one-dimensional periodic Cartesian communicator and stores results in increasing Cartesian-rank order. A d-dimensional torus can apply ring-style exchanges one coordinate dimension at a time; each phase must forward the blocks already learned in that dimension, while keeping their coordinate-derived displacements.')+
h('Use a two-phase gather on a 2-D mesh')+
p('For an R×C nonperiodic mesh with root at coordinate (0,0), first gather each row toward its column-zero rank. Each row root now owns C consecutive rank contributions. Then gather those row buffers up column zero to the root. This takes two collective stages and keeps the second-stage messages grouped by row. It works for rectangular meshes and does not require a power-of-two number of ranks. The shown example assumes one equal count per rank, a full communicator of R×C ranks, row-major Cartesian rank order, and counts that fit MPI’s `int` interface; use a vector collective for unequal contributions and large-count routines when required.')+
worked('Trace the two topology schedules with six contributions.', ['On a four-rank ring, rank 0 starts with A0, receives A3 in round 1, A2 in round 2, and A1 in round 3. It stores each received block at its source-rank displacement, so its final output is [A0,A1,A2,A3].','On a 2×3 mesh, the row gathers produce [A00,A01,A02] at (0,0) and [A10,A11,A12] at (1,0). The column gather then sends the second row buffer to (0,0).'], 'The ring gives every rank every contribution after three rounds. The mesh gather gives only root (0,0) all six contributions, in row-major rank order. The required destination pattern determines which collective is appropriate.')+
codeVariants([
 {label:'C/MPI · ring or 1-D torus',code:MPI_RING_ALLGATHER,explanation:'Create `ring` with MPI_Cart_create using dimensions {P} and periods {1}. MPI_Cart_shift obtains the two wraparound neighbors. Every round forwards one block and receives one new block; `origin` tracks which rank owns the outgoing block so the final buffer is rank ordered. The network schedule has P−1 rounds, sends count items per round, and uses O(P·count) output storage per rank. The two buffers must not overlap.'},
 {label:'C/MPI · 2-D mesh gather',code:MPI_MESH_GATHER,explanation:'Create a nonperiodic Cartesian communicator with dimensions {R,C} and reorder disabled. Splitting by row then column makes column-zero the root of every row communicator; splitting by column then row makes row-zero root of the column-zero communicator. The first MPI_Gather combines C inputs per row. Only column-zero ranks then enter the second gather, whose communicator consists exactly of those row roots. `root_result` is significant only at Cartesian rank zero; the product count and allocation sizes must not overflow.'}
]);
LESSONS.find(l=>l.id==='mpi-patterns').sources.push({title:'Open MPI · MPI_Cart_create',url:'https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Cart_create.3.html'},{title:'Open MPI · MPI_Cart_shift',url:'https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Cart_shift.3.html'},{title:'Open MPI · MPI_Comm_split',url:'https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Comm_split.3.html'});
Object.assign(GLOSSARY,{
 'hypercube':['Hypercube topology','A network model where each rank has a d-bit coordinate and neighbors differ in one bit. With P=2ᵈ ranks, there are d dimensions; XOR with 2ᵏ selects the neighbor in dimension k.','mpi-patterns'],
 'ring topology':['Ring topology','Ranks form a cycle, each with a left and right neighbor. A circulating algorithm can move one rank’s block per round; P−1 rounds suffice for every rank to learn all equal-sized blocks.','mpi-patterns'],
 'torus topology':['Torus topology','A mesh with periodic wraparound links. A one-dimensional torus is a ring; higher-dimensional tori connect opposite edges along each coordinate dimension.','mpi-patterns'],
 'mesh topology':['Mesh topology','Ranks are arranged in a grid with neighbor links between adjacent coordinates. A two-dimensional mesh can gather across rows and then along a column.','mpi-patterns']
});

const MPI_RING_GATHER=`#include <mpi.h>
#include <stdlib.h>
#include <string.h>

void ring_chain_gather(const long long *local, long long *root_result,
                       int count, MPI_Comm ring) {
    int rank, size;
    MPI_Comm_rank(ring, &rank);
    MPI_Comm_size(ring, &size);
    long long *partial = malloc((size_t)size * count * sizeof *partial);
    if (size == 1) {
        memcpy(root_result, local, (size_t)count * sizeof *local);
    } else if (rank == size - 1) {
        memcpy(partial + (size_t)rank * count, local,
               (size_t)count * sizeof *local);
        MPI_Send(partial + (size_t)rank * count, count, MPI_LONG_LONG_INT,
                 rank - 1, 94, ring);
    } else if (rank > 0) {
        int received = (size - rank - 1) * count;
        MPI_Recv(partial + (size_t)(rank + 1) * count, received,
                 MPI_LONG_LONG_INT, rank + 1, 94, ring, MPI_STATUS_IGNORE);
        memcpy(partial + (size_t)rank * count, local,
               (size_t)count * sizeof *local);
        MPI_Send(partial + (size_t)rank * count, (size - rank) * count,
                 MPI_LONG_LONG_INT, rank - 1, 94, ring);
    } else {
        if (size > 1)
            MPI_Recv(partial + count, (size - 1) * count,
                     MPI_LONG_LONG_INT, 1, 94, ring, MPI_STATUS_IGNORE);
        memcpy(partial, local, (size_t)count * sizeof *local);
        memcpy(root_result, partial,
               (size_t)size * count * sizeof *partial);
    }
    free(partial);
}`;
const MPI_HYPERCUBE_ALLREDUCE=`#include <mpi.h>
#include <stdlib.h>

void hypercube_sum(long long *values, int count, MPI_Comm cube) {
    int rank, size;
    MPI_Comm_rank(cube, &rank);
    MPI_Comm_size(cube, &size);
    long long *incoming = malloc((size_t)count * sizeof *incoming);
    for (int mask = 1; mask < size; mask <<= 1) {
        int partner = rank ^ mask;
        MPI_Sendrecv(values, count, MPI_LONG_LONG_INT, partner, 95,
                     incoming, count, MPI_LONG_LONG_INT, partner, 95,
                     cube, MPI_STATUS_IGNORE);
        for (int i = 0; i < count; ++i) values[i] += incoming[i];
    }
    free(incoming);
}`;
const MPI_MESH_BCAST=`#include <mpi.h>

void mesh_broadcast(long long *values, int count, int rows, int cols,
                    MPI_Comm parent) {
    int dims[2] = {rows, cols}, periods[2] = {0, 0};
    int rank, coords[2];
    MPI_Comm mesh, row_comm, col_comm;
    MPI_Cart_create(parent, 2, dims, periods, 0, &mesh);
    MPI_Comm_rank(mesh, &rank);
    MPI_Cart_coords(mesh, rank, 2, coords);
    MPI_Comm_split(mesh, coords[0], coords[1], &row_comm);
    MPI_Comm_split(mesh, coords[1], coords[0], &col_comm);
    if (coords[0] == 0)
        MPI_Bcast(values, count, MPI_LONG_LONG_INT, 0, row_comm);
    MPI_Bcast(values, count, MPI_LONG_LONG_INT, 0, col_comm);
    MPI_Comm_free(&col_comm);
    MPI_Comm_free(&row_comm);
    MPI_Comm_free(&mesh);
}`;
LESSONS.find(l=>l.id==='mpi-patterns').body +=
h('More topology-matched collective schedules')+
p('The best schedule depends on whether the result belongs at one root, everywhere, or in distributed segments. A chain can aggregate to one ring root; recursive doubling combines equal-sized vectors across hypercube dimensions; a mesh broadcast can move data first across one coordinate, then the other. These are understandable reference implementations under stated assumptions, not promises about which algorithm a production MPI library will select.')+
h('Gather on a ring when only one rank needs the result')+
p('A root-only gather on the ring can fold adjacent rank intervals toward rank zero. Rank P−1 starts with its own block and sends it to P−2. Each rank appends its own block before forwarding the growing interval to its left neighbor. Rank zero receives [A1,…,A(P−1)], places A0 first, and gets the complete rank-ordered result. Unlike ring all-gather, intermediate ranks do not retain everyone’s data after forwarding. The path is intentionally simple: the largest message crosses the final links, so its total forwarded volume can be quadratic in P. A balanced tree can reduce that bottleneck when the topology allows suitable routes.')+
worked('With four ranks and one item each, trace the ring gather toward root 0.', ['Rank 3 sends [A3] to rank 2. Rank 2 prepends its own contribution and sends [A2,A3] to rank 1.','Rank 1 prepends A1 and sends [A1,A2,A3] to rank 0.','Rank 0 places A0 first.'], 'The root receives [A0,A1,A2,A3]. The chain uses three message hops and transmits 1+2+3=6 items in total, versus three items in the final receive. This is a useful topology exercise, not the lowest-traffic gather.')+
h('Reduce across hypercube dimensions')+
p('In a d-dimensional hypercube with P=2ᵈ ranks, rank r has a neighbor r XOR 2ᵏ in dimension k. For an elementwise sum, each rank exchanges its current partial vector with that neighbor and adds the received vector. In round k, each value already represents a group of 2ᵏ ranks; pairing the groups doubles the represented set. After d rounds every rank has the sum. Each rank sends one count-element vector per dimension, so the schedule has log₂P rounds and O(count·log P) sent items per rank. The communicator size must be a power of two and rank numbering must match the hypercube coordinates.')+
worked('For four ranks holding scalar values 1, 2, 3, and 4, list the hypercube sum rounds.', ['Mask 1 pairs (0,1) and (2,3), producing partial sums 3 and 7 at both members of each pair.','Mask 2 pairs the two groups, so every rank combines 3 and 7.'], 'Every rank ends with 10 after log₂4=2 exchanges. For vectors, the same partner schedule adds corresponding entries. The operation here is sum; other operations need their associativity and ordering rules stated.')+
h('Broadcast across the two mesh coordinates')+
p('For a nonperiodic R×C mesh with source at (0,0), first broadcast along row zero so every rank (0,c) has the value. Then each column broadcasts from its row-zero member to the remaining rows. Creating row and column communicators from Cartesian coordinates keeps each phase on one logical mesh dimension. Every rank joins the broadcast on its own column communicator; only row-zero ranks join the first phase on row zero. The critical path follows two dimensions rather than a single path through all R×C ranks.')+
codeVariants([
 {label:'C/MPI · ring chain gather',code:MPI_RING_GATHER,explanation:'The ring ranks are ordered 0,…,P−1 around the ring and root is rank 0. The code sends each growing contiguous interval leftward; receives match the next rank to the right, so the blocking chain has no cycle. Every rank allocates a full-size temporary buffer for clarity, although a memory-optimized version can allocate only the interval it forwards. Counts such as `(size-rank)*count` must fit MPI’s count type. Use MPI_Gather in ordinary application code unless this schedule is specifically being studied.'},
 {label:'C/MPI · hypercube sum all-reduce',code:MPI_HYPERCUBE_ALLREDUCE,explanation:'The communicator has exactly P=2^d ranks with binary-coordinate rank IDs, and every rank begins with a count-element contribution vector. XOR with each power of two selects one neighbor dimension. Each pair exchanges disjoint partial sums and both add the other group’s contribution. At completion every rank holds the full elementwise sum. The code assumes addition does not overflow and the count allocation succeeds; it is not valid unchanged for arbitrary non-power-of-two sizes.'},
 {label:'C/MPI · 2-D mesh broadcast',code:MPI_MESH_BCAST,explanation:'The Cartesian communicator has exactly rows×cols ranks, no periodic boundaries, and reorder disabled, so rank zero is coordinate (0,0). Row communicators are ordered by column and column communicators by row. The first phase runs only among row-zero ranks; the second runs in every column, rooted at its row-zero member. All ranks must call the collectives in their communicator in the same order. MPI_Bcast may itself use a tuned tree within each row or column.'}
]);
LESSONS.find(l=>l.id==='mpi-patterns').sources.push({title:'Open MPI · MPI_Allreduce',url:'https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Allreduce.3.html'},{title:'Open MPI · MPI_Bcast',url:'https://docs.open-mpi.org/en/v5.0.x/man-openmpi/man3/MPI_Bcast.3.html'});
Object.assign(GLOSSARY,{
 'recursive doubling':['Recursive doubling','A communication schedule where each round exchanges a partial result with a partner at a power-of-two distance. Each round doubles the number of ranks represented by the partial result.','mpi-patterns'],
 'collective algorithm':['Collective algorithm','A schedule of point-to-point or collective communication that realizes an operation such as gather, broadcast, or all-reduce. Different schedules trade message rounds, traffic, and storage.','mpi-patterns']
});
