# 项目简介
一个图片处理的工具项目。可以对图片进行各种处理。例如：切割图片、将图片指定区域转成透明。

他是一个workflow，用户可以指定一系列的action，系统会依次运行action

# 技术栈
electron、typescript、nodejs

# 需求文档和设计文档
都放在doc目录下，文档名分别为`${模块}.md`。

 
## 开发
当我说“开发${模块}”时候，读取项目内的 `doc/${模块}.md`。根据文档内容进行开发。如果文档中写有开发任务，则按开发步骤进行开发。**注意**，每次只开发一个步骤。等待我验收完成，说“开始下一步”才继续开发下一步。

# 数据存储
所有数据都存在根目录json文件夹下面。
## workFlow
workflow数据存在根目录 `json/workflow.json`。

格式如下：
``` javascript
{
  datas:[ //用户新建的多个工作流
    {
      id:'11111',
      name:'透明化',
      actions:[
        //多个action对象
        {
          id:'action-uuid',
          imageActionKey:'ReadFile',
          param:{
            file:"d://aa//1.jpg"
          }
        }

      ]
    }
  ]
}
```

## workflow的数据存储机制
对 workflow 是操作 `WorkFlowDomain.workFlowMap` 中的 workflow 实例。
- `saveToCache`：只写入内存中的 `workFlowMap`，不落盘。
- `save`：先更新缓存，再把对应 workflow 写入 `json/workflow.json`。
- `delete`：同时更新缓存并立刻写回 json 文件。
- `getById`：优先从 `workFlowMap` 读取；内存没有时再回读 json 文件。


# 单元测试
开发完以后请写单元测试并运行。
