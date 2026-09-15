# 简介
图片的处理类。每个图片的处理action都是ImageAction的子类。workFlow根据action的imageActionKey从工厂类（ImageActionFac）中取得。

# 方法与属性

## start 方法
处理方法的入口方法，被workflow或者上一个action调用。

## nextAction属性
下一个处理action，通过该属性，所有的action才能串成一个workflow


## beforeProcess 和 process

ImageAction是一个状态类。process每次根据状态返回一个ImageBuffer，确定下一个ImageAction是否要继续处理（null就是处理完成不需要处理了。）。

beforeProcess则初始化Action的状态。

例如读取目录文件列表的imageAction。
- beforeProcessk可以根据目录读取出所有的文件路径放在一个数组里面，并清空计数器。
- process则根据计数器去数组中获取文件路径，读取文件的buffer，给下一个action进行处理。当计数器大于文件长度则返回null（停止处理）

这样的设计是避免一次性读入所有的文件内容到内存中。
