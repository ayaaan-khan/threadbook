#include <mpi.h>
#include <stdio.h>
#include <stdlib.h>
#include <errno.h>

int main(int argc, char **argv) {
    MPI_Init(&argc, &argv);
    int rank, size;
    MPI_Comm_rank(MPI_COMM_WORLD, &rank);
    MPI_Comm_size(MPI_COMM_WORLD, &size);

    int n = 11;
    if (rank == 0 && argc > 1) {
        char *end;
        errno = 0;
        long parsed = strtol(argv[1], &end, 10);
        if (errno || end == argv[1] || *end ||
            parsed < 0 || parsed > 1000000) {
            fprintf(stderr, "N must be 0..1000000\n");
            MPI_Abort(MPI_COMM_WORLD, 1);
        }
        n = (int)parsed;
    }
    MPI_Bcast(&n, 1, MPI_INT, 0, MPI_COMM_WORLD);

    int local_n = n / size + (rank < n % size);
    int *local = malloc((local_n ? local_n : 1) * sizeof(int));
    int *data = NULL, *counts = NULL, *offsets = NULL;
    if (!local) MPI_Abort(MPI_COMM_WORLD, 2);

    if (rank == 0) {
        data = malloc((n ? n : 1) * sizeof(int));
        counts = malloc((size_t)size * sizeof(int));
        offsets = malloc((size_t)size * sizeof(int));
        if (!data || !counts || !offsets)
            MPI_Abort(MPI_COMM_WORLD, 2);
        int offset = 0;
        for (int r = 0; r < size; r++) {
            counts[r] = n / size + (r < n % size);
            offsets[r] = offset;
            offset += counts[r];
        }
        for (int i = 0; i < n; i++) data[i] = i + 1;
    }

    MPI_Scatterv(data, counts, offsets, MPI_INT,
                 local, local_n, MPI_INT, 0, MPI_COMM_WORLD);
    long long local_sum = 0, total = 0;
    for (int i = 0; i < local_n; i++) local_sum += local[i];
    MPI_Reduce(&local_sum, &total, 1, MPI_LONG_LONG_INT,
               MPI_SUM, 0, MPI_COMM_WORLD);
    if (rank == 0)
        printf("Sum = %lld (check: %lld)\n",
               total, (long long)n * (n + 1) / 2);

    free(local);
    free(data); free(counts); free(offsets);
    MPI_Finalize();
    return 0;
}
