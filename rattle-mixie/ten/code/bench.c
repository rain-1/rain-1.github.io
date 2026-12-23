#include <stdint.h>
#include <stdio.h>
#include <dlfcn.h>
#include <time.h>
#include <stdlib.h>
typedef uint64_t W;
static W a[65536];
double now(){struct timespec t;clock_gettime(CLOCK_MONOTONIC,&t);return 1e9*t.tv_sec+t.tv_nsec;}
int main(int argc,char **v){
void *lib=dlopen(v[1],RTLD_NOW);if(!lib)return 1;
W (*fn)(W*,W,W)=dlsym(lib,"compiled");
int x=atoi(v[2]),y=atoi(v[3]);for(int i=4;i<argc;i++)a[i-4]=atoi(v[i]);
W r=fn(a,x,y);printf("%lu ",r);
for(int j=0;j<9;j++){int n=1;double d;do{n*=2;double t=now();for(int i=0;i<n;i++)if(fn(a,x,y)!=r)return 2;d=now()-t;}while(d<10000000);printf("%.4f ",d/n);}
}
