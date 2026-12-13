CC = gcc
CFLAGS = -Wall -Wextra -O2
LDFLAGS = -shared

all: hybrid_bplus_tree.dll cli_demo.exe

hybrid_bplus_tree.dll: hybrid_bplus_tree.c hybrid_bplus_tree.h
	$(CC) $(CFLAGS) $(LDFLAGS) -o hybrid_bplus_tree.dll hybrid_bplus_tree.c

cli_demo.exe: cli_demo.c hybrid_bplus_tree.c hybrid_bplus_tree.h
	$(CC) $(CFLAGS) -o cli_demo.exe cli_demo.c hybrid_bplus_tree.c

clean:
	rm -f *.o *.dll *.exe
